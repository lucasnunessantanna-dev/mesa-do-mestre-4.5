ALTER TABLE public.campaigns ADD COLUMN scene text NOT NULL DEFAULT '';

CREATE TABLE public.master_notes (
  player_id uuid PRIMARY KEY REFERENCES public.campaign_players(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  body text NOT NULL DEFAULT '' CHECK (length(body) <= 2000),
  shared boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.master_notes TO service_role;
ALTER TABLE public.master_notes ENABLE ROW LEVEL SECURITY;
CREATE INDEX master_notes_campaign_idx ON public.master_notes(campaign_id);

CREATE FUNCTION public.set_scene(p_campaign uuid, p_text text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
IF length(coalesce(p_text,'')) > 2000 THEN RAISE EXCEPTION 'Texto muito longo.'; END IF;
UPDATE public.campaigns SET scene=coalesce(p_text,'') WHERE id=p_campaign AND master_id=auth.uid();
IF NOT FOUND THEN RAISE EXCEPTION 'Só o mestre pode editar a cena.'; END IF; END $$;

CREATE FUNCTION public.set_master_note(p_player uuid, p_text text, p_shared boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_campaign uuid; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
IF length(coalesce(p_text,'')) > 2000 THEN RAISE EXCEPTION 'Texto muito longo.'; END IF;
SELECT c.id INTO v_campaign FROM public.campaign_players p JOIN public.campaigns c ON c.id=p.campaign_id WHERE p.id=p_player AND c.master_id=auth.uid();
IF v_campaign IS NULL THEN RAISE EXCEPTION 'Só o mestre pode escrever anotações.'; END IF;
INSERT INTO public.master_notes(player_id,campaign_id,body,shared) VALUES (p_player,v_campaign,coalesce(p_text,''),coalesce(p_shared,false))
ON CONFLICT (player_id) DO UPDATE SET body=excluded.body, shared=excluded.shared, updated_at=now(); END $$;

REVOKE EXECUTE ON FUNCTION public.set_scene(uuid,text), public.set_master_note(uuid,text,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_scene(uuid,text), public.set_master_note(uuid,text,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.room_state(p_campaign uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_room public.campaigns; v_rolls jsonb; v_notes jsonb; v_master boolean; BEGIN
SELECT * INTO v_room FROM public.campaigns WHERE id=p_campaign AND id IN (SELECT public.my_campaign_ids()); IF NOT FOUND THEN RAISE EXCEPTION 'Sem acesso.'; END IF;
v_master := v_room.master_id = auth.uid();
SELECT coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) INTO v_rolls FROM (SELECT id,roller_name,dice,sides,results,total,created_at FROM public.dice_rolls WHERE campaign_id=p_campaign ORDER BY created_at DESC LIMIT 15) t;
SELECT coalesce(jsonb_agg(jsonb_build_object('player_id',n.player_id,'body',n.body,'shared',n.shared)),'[]'::jsonb) INTO v_notes FROM public.master_notes n JOIN public.campaign_players p ON p.id=n.player_id WHERE n.campaign_id=p_campaign AND (v_master OR (n.shared AND n.body<>'' AND p.user_id=auth.uid()));
RETURN jsonb_build_object('status',v_room.status,'map_x',v_room.map_x,'map_y',v_room.map_y,'rolls',v_rolls,'scene',v_room.scene,'notes',v_notes); END $$;

CREATE OR REPLACE FUNCTION public.guest_action(p_hash text,p_action text,p_data jsonb DEFAULT '{}'::jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_uid uuid; v_room public.campaigns; v_result jsonb; BEGIN
SELECT id INTO v_uid FROM public.guest_sessions WHERE token_hash=p_hash AND expires_at>now(); IF v_uid IS NULL THEN RAISE EXCEPTION 'Sessão de convidado encerrada. Entre novamente como convidado.'; END IF;
PERFORM set_config('request.jwt.claim.sub',v_uid::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',v_uid,'role','authenticated')::text,true);
CASE p_action
WHEN 'identity' THEN RETURN jsonb_build_object('id',v_uid);
WHEN 'end' THEN UPDATE public.guest_sessions SET expires_at=now() WHERE id=v_uid; RETURN 'true'::jsonb;
WHEN 'characters' THEN SELECT coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) INTO v_result FROM (SELECT id,name,class_id,hp,mana,coins,clan FROM public.characters WHERE user_id=v_uid ORDER BY created_at DESC LIMIT 100) t; RETURN v_result;
WHEN 'save' THEN RETURN to_jsonb(public.create_character_with_clan(p_data->>'name',p_data->>'classId',p_data->>'clan'));
WHEN 'create' THEN RETURN to_jsonb(public.create_campaign(p_data->>'name'));
WHEN 'join' THEN RETURN public.join_campaign(p_data->>'code',(p_data->>'characterId')::uuid);
WHEN 'delete_character' THEN PERFORM public.delete_character((p_data->>'id')::uuid); RETURN 'true'::jsonb;
WHEN 'delete_campaign' THEN PERFORM public.delete_campaign((p_data->>'id')::uuid); RETURN 'true'::jsonb;
WHEN 'leave' THEN PERFORM public.leave_campaign((p_data->>'id')::uuid); RETURN 'true'::jsonb;
WHEN 'start_game' THEN PERFORM public.start_game((p_data->>'id')::uuid,(p_data->>'playing')::boolean); RETURN 'true'::jsonb;
WHEN 'move_party' THEN PERFORM public.move_party((p_data->>'id')::uuid,(p_data->>'x')::numeric,(p_data->>'y')::numeric); RETURN 'true'::jsonb;
WHEN 'backstory' THEN PERFORM public.set_backstory((p_data->>'id')::uuid,p_data->>'text'); RETURN 'true'::jsonb;
WHEN 'scene' THEN PERFORM public.set_scene((p_data->>'id')::uuid,p_data->>'text'); RETURN 'true'::jsonb;
WHEN 'note' THEN PERFORM public.set_master_note((p_data->>'playerId')::uuid,p_data->>'text',(p_data->>'shared')::boolean); RETURN 'true'::jsonb;
WHEN 'roll' THEN RETURN public.roll_dice((p_data->>'id')::uuid,(p_data->>'dice')::int,(p_data->>'sides')::int);
WHEN 'campaigns' THEN SELECT coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) INTO v_result FROM (SELECT id,name,code,master_id,created_at FROM public.campaigns WHERE id IN (SELECT public.my_campaign_ids()) ORDER BY created_at DESC LIMIT 100) t; RETURN v_result;
WHEN 'room' THEN SELECT * INTO v_room FROM public.campaigns WHERE id=(p_data->>'id')::uuid AND id IN (SELECT public.my_campaign_ids()); IF NOT FOUND THEN RAISE EXCEPTION 'Campanha não encontrada ou sem acesso.'; END IF; SELECT coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) INTO v_result FROM (SELECT id,user_id,character_name,class_id,hp,mana,clan,backstory FROM public.campaign_players WHERE campaign_id=v_room.id ORDER BY joined_at LIMIT 6) t; RETURN jsonb_build_object('id',v_room.id,'name',v_room.name,'code',v_room.code,'master_id',v_room.master_id,'players',v_result,'isMaster',v_room.master_id=v_uid) || public.room_state(v_room.id);
ELSE RAISE EXCEPTION 'Ação inválida.'; END CASE; END $$;