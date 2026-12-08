/*
# Game table: dice, backstory, scene, notes, items, vitals, attributes

1. Modified Tables
- `campaigns`: adds status ('lobby'/'playing'), map_x/map_y, scene.
- `campaign_players`: adds backstory.
- `characters`: adds forca/defesa/agilidade/pericia/percepcao (smallint, null until rolled).
2. New Tables
- `dice_rolls`: every roll made at a table (results array + total).
- `master_notes`: per-player master notes, optionally shared with the player.
- `campaign_items`: items created by the master, optionally handed to a player.
3. Functions (SECURITY DEFINER, EXECUTE revoked from PUBLIC/anon)
- `delete_character`, `delete_campaign`: owner-only removals.
- `start_game`, `move_party`: master-only session control and map movement.
- `roll_dice`: server-side dice roll, logged to dice_rolls.
- `room_state`: full room snapshot (rolls, scene, notes, items) respecting visibility.
- `set_backstory`, `set_scene`, `set_master_note`: text tools with length limits.
- `add_item`, `give_item`, `delete_item`: master item management with backpack limits.
- `adjust_vitals`: master-only hp/mana changes, clamped 0..999.
- `attribute_penalty`, `roll_attribute`: one-time d20 attribute rolls minus class penalty.
- `guest_action`: dispatcher for guest sessions covering every action above.
4. Security
- RLS on all new tables; service-role grants only (access goes through the functions).
5. Notes
- Recreates drizzle migrations 0001-0005 of the original project on this empty database.
*/

ALTER TABLE public.campaigns ADD COLUMN status text NOT NULL DEFAULT 'lobby', ADD COLUMN map_x numeric NOT NULL DEFAULT 50, ADD COLUMN map_y numeric NOT NULL DEFAULT 50;
CREATE TABLE public.dice_rolls (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE, user_id uuid NOT NULL, roller_name text NOT NULL, dice int NOT NULL, sides int NOT NULL, results int[] NOT NULL, total int NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX dice_rolls_campaign_idx ON public.dice_rolls(campaign_id, created_at DESC);
GRANT ALL ON public.dice_rolls TO service_role;
ALTER TABLE public.dice_rolls ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.start_game(p_campaign uuid, p_playing boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF; UPDATE public.campaigns SET status=CASE WHEN p_playing THEN 'playing' ELSE 'lobby' END WHERE id=p_campaign AND master_id=auth.uid(); IF NOT FOUND THEN RAISE EXCEPTION 'Só o mestre pode iniciar o jogo.'; END IF; END $$;
CREATE FUNCTION public.move_party(p_campaign uuid, p_x numeric, p_y numeric) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF; UPDATE public.campaigns SET map_x=greatest(0,least(100,p_x)), map_y=greatest(0,least(100,p_y)) WHERE id=p_campaign AND master_id=auth.uid(); IF NOT FOUND THEN RAISE EXCEPTION 'Só o mestre pode mover o grupo.'; END IF; END $$;
CREATE FUNCTION public.roll_dice(p_campaign uuid, p_dice int, p_sides int) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_name text; v_results int[]; v_master uuid; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
IF p_dice<1 OR p_dice>20 OR p_sides NOT IN (4,6,8,10,12,20,100) THEN RAISE EXCEPTION 'Dados inválidos.'; END IF;
SELECT master_id INTO v_master FROM public.campaigns WHERE id=p_campaign AND id IN (SELECT public.my_campaign_ids()); IF NOT FOUND THEN RAISE EXCEPTION 'Sem acesso à campanha.'; END IF;
IF v_master=auth.uid() THEN v_name:='Mestre'; ELSE SELECT character_name INTO v_name FROM public.campaign_players WHERE campaign_id=p_campaign AND user_id=auth.uid() LIMIT 1; END IF;
SELECT array_agg(1+floor(random()*p_sides)::int) INTO v_results FROM generate_series(1,p_dice);
INSERT INTO public.dice_rolls(campaign_id,user_id,roller_name,dice,sides,results,total) VALUES (p_campaign,auth.uid(),coalesce(v_name,'Jogador'),p_dice,p_sides,v_results,(SELECT sum(x) FROM unnest(v_results) x));
RETURN to_jsonb(v_results); END $$;
CREATE FUNCTION public.room_state(p_campaign uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_room public.campaigns; v_rolls jsonb; BEGIN
SELECT * INTO v_room FROM public.campaigns WHERE id=p_campaign AND id IN (SELECT public.my_campaign_ids()); IF NOT FOUND THEN RAISE EXCEPTION 'Sem acesso.'; END IF;
SELECT coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) INTO v_rolls FROM (SELECT id,roller_name,dice,sides,results,total,created_at FROM public.dice_rolls WHERE campaign_id=p_campaign ORDER BY created_at DESC LIMIT 15) t;
RETURN jsonb_build_object('status',v_room.status,'map_x',v_room.map_x,'map_y',v_room.map_y,'rolls',v_rolls); END $$;
REVOKE EXECUTE ON FUNCTION public.start_game(uuid,boolean), public.move_party(uuid,numeric,numeric), public.roll_dice(uuid,int,int), public.room_state(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_game(uuid,boolean), public.move_party(uuid,numeric,numeric), public.roll_dice(uuid,int,int), public.room_state(uuid) TO authenticated, service_role;
ALTER TABLE public.campaign_players ADD COLUMN backstory text NOT NULL DEFAULT '';
CREATE FUNCTION public.set_backstory(p_campaign uuid, p_text text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF; IF length(p_text)>4000 THEN RAISE EXCEPTION 'História muito longa.'; END IF; UPDATE public.campaign_players SET backstory=p_text WHERE campaign_id=p_campaign AND user_id=auth.uid(); IF NOT FOUND THEN RAISE EXCEPTION 'Você não está nesta campanha.'; END IF; END $$;
REVOKE EXECUTE ON FUNCTION public.set_backstory(uuid,text) FROM PUBLIC, anon; GRANT EXECUTE ON FUNCTION public.set_backstory(uuid,text) TO authenticated, service_role;
CREATE FUNCTION public.delete_character(p_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF; IF NOT EXISTS(SELECT 1 FROM public.characters WHERE id=p_id AND user_id=auth.uid()) THEN RAISE EXCEPTION 'Personagem não encontrado.'; END IF; DELETE FROM public.campaign_players WHERE character_id=p_id AND user_id=auth.uid(); DELETE FROM public.characters WHERE id=p_id AND user_id=auth.uid(); END $$;
REVOKE EXECUTE ON FUNCTION public.delete_character(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.delete_character(uuid) TO authenticated;
CREATE FUNCTION public.delete_campaign(p_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF; DELETE FROM public.campaigns WHERE id=p_id AND master_id=auth.uid(); IF NOT FOUND THEN RAISE EXCEPTION 'Só o mestre pode excluir esta campanha.'; END IF; END $$;
REVOKE EXECUTE ON FUNCTION public.delete_campaign(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.delete_campaign(uuid) TO authenticated;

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

CREATE TABLE public.campaign_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  player_id uuid REFERENCES public.campaign_players(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 40),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.campaign_items TO service_role;
ALTER TABLE public.campaign_items ENABLE ROW LEVEL SECURITY;
CREATE INDEX campaign_items_campaign_idx ON public.campaign_items(campaign_id);
CREATE INDEX campaign_items_player_idx ON public.campaign_items(player_id);
CREATE FUNCTION public.add_item(p_campaign uuid, p_name text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_name text := btrim(coalesce(p_name,'')); v_id uuid; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
IF length(v_name) < 1 OR length(v_name) > 40 THEN RAISE EXCEPTION 'Nome de item inválido.'; END IF;
PERFORM 1 FROM public.campaigns WHERE id=p_campaign AND master_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Só o mestre pode criar itens.'; END IF;
IF (SELECT count(*) FROM public.campaign_items WHERE campaign_id=p_campaign) >= 60 THEN RAISE EXCEPTION 'Limite de itens da campanha atingido.'; END IF;
INSERT INTO public.campaign_items(campaign_id,name) VALUES (p_campaign,v_name) RETURNING id INTO v_id; RETURN v_id; END $$;
CREATE FUNCTION public.give_item(p_item uuid, p_player uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_campaign uuid; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
SELECT c.id INTO v_campaign FROM public.campaign_items i JOIN public.campaigns c ON c.id=i.campaign_id WHERE i.id=p_item AND c.master_id=auth.uid() FOR UPDATE OF c;
IF v_campaign IS NULL THEN RAISE EXCEPTION 'Só o mestre pode entregar itens.'; END IF;
IF p_player IS NOT NULL THEN
  PERFORM 1 FROM public.campaign_players WHERE id=p_player AND campaign_id=v_campaign;
  IF NOT FOUND THEN RAISE EXCEPTION 'Jogador não está nesta mesa.'; END IF;
  IF (SELECT count(*) FROM public.campaign_items WHERE player_id=p_player AND id<>p_item) >= 6 THEN RAISE EXCEPTION 'A mochila está cheia.'; END IF;
END IF;
UPDATE public.campaign_items SET player_id=p_player WHERE id=p_item; END $$;
CREATE FUNCTION public.delete_item(p_item uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
DELETE FROM public.campaign_items i USING public.campaigns c WHERE i.id=p_item AND c.id=i.campaign_id AND c.master_id=auth.uid();
IF NOT FOUND THEN RAISE EXCEPTION 'Só o mestre pode apagar itens.'; END IF; END $$;
REVOKE EXECUTE ON FUNCTION public.add_item(uuid,text), public.give_item(uuid,uuid), public.delete_item(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_item(uuid,text), public.give_item(uuid,uuid), public.delete_item(uuid) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.room_state(p_campaign uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_room public.campaigns; v_rolls jsonb; v_notes jsonb; v_items jsonb; v_master boolean; BEGIN
SELECT * INTO v_room FROM public.campaigns WHERE id=p_campaign AND id IN (SELECT public.my_campaign_ids()); IF NOT FOUND THEN RAISE EXCEPTION 'Sem acesso.'; END IF;
v_master := v_room.master_id = auth.uid();
SELECT coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) INTO v_rolls FROM (SELECT id,roller_name,dice,sides,results,total,created_at FROM public.dice_rolls WHERE campaign_id=p_campaign ORDER BY created_at DESC LIMIT 15) t;
SELECT coalesce(jsonb_agg(jsonb_build_object('player_id',n.player_id,'body',n.body,'shared',n.shared)),'[]'::jsonb) INTO v_notes FROM public.master_notes n JOIN public.campaign_players p ON p.id=n.player_id WHERE n.campaign_id=p_campaign AND (v_master OR (n.shared AND n.body<>'' AND p.user_id=auth.uid()));
SELECT coalesce(jsonb_agg(jsonb_build_object('id',i.id,'player_id',i.player_id,'name',i.name) ORDER BY i.created_at, i.id),'[]'::jsonb) INTO v_items FROM public.campaign_items i LEFT JOIN public.campaign_players p ON p.id=i.player_id WHERE i.campaign_id=p_campaign AND (v_master OR p.user_id=auth.uid());
RETURN jsonb_build_object('status',v_room.status,'map_x',v_room.map_x,'map_y',v_room.map_y,'rolls',v_rolls,'scene',v_room.scene,'notes',v_notes,'items',v_items); END $$;

CREATE FUNCTION public.adjust_vitals(p_player uuid, p_stat text, p_delta integer) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_value integer; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
IF p_stat NOT IN ('hp','mana') THEN RAISE EXCEPTION 'Escolha vida ou mana.'; END IF;
IF p_delta IS NULL OR p_delta = 0 OR p_delta < -999 OR p_delta > 999 THEN RAISE EXCEPTION 'Quantidade inválida.'; END IF;
PERFORM 1 FROM public.campaign_players p JOIN public.campaigns c ON c.id=p.campaign_id WHERE p.id=p_player AND c.master_id=auth.uid() FOR UPDATE OF p;
IF NOT FOUND THEN RAISE EXCEPTION 'Só o mestre pode mudar vida e mana.'; END IF;
IF p_stat='hp' THEN UPDATE public.campaign_players SET hp=least(999,greatest(0,hp+p_delta)) WHERE id=p_player RETURNING hp INTO v_value;
ELSE UPDATE public.campaign_players SET mana=least(999,greatest(0,mana+p_delta)) WHERE id=p_player RETURNING mana INTO v_value; END IF;
RETURN v_value; END $$;
REVOKE EXECUTE ON FUNCTION public.adjust_vitals(uuid,text,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.adjust_vitals(uuid,text,integer) TO authenticated, service_role;

ALTER TABLE public.characters ADD COLUMN forca smallint, ADD COLUMN defesa smallint, ADD COLUMN agilidade smallint, ADD COLUMN pericia smallint, ADD COLUMN percepcao smallint;
CREATE FUNCTION public.attribute_penalty(p_class text,p_attr text) RETURNS int LANGUAGE sql IMMUTABLE SET search_path=public AS $$
  SELECT CASE p_class
    WHEN 'mago' THEN CASE p_attr WHEN 'forca' THEN 8 WHEN 'defesa' THEN 6 WHEN 'agilidade' THEN 4 WHEN 'pericia' THEN 2 ELSE 3 END
    WHEN 'arqueiro' THEN CASE p_attr WHEN 'forca' THEN 7 WHEN 'defesa' THEN 7 WHEN 'agilidade' THEN 2 WHEN 'pericia' THEN 4 ELSE 3 END
    ELSE CASE p_attr WHEN 'forca' THEN 2 WHEN 'defesa' THEN 3 WHEN 'agilidade' THEN 8 WHEN 'pericia' THEN 5 ELSE 5 END
  END
$$;
CREATE FUNCTION public.roll_attribute(p_character uuid,p_attr text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_c public.characters; v_roll int; v_pen int; v_val int;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  IF p_attr NOT IN ('forca','defesa','agilidade','pericia','percepcao') THEN RAISE EXCEPTION 'Atributo inválido.'; END IF;
  SELECT * INTO v_c FROM public.characters WHERE id=p_character AND user_id=auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Personagem não encontrado.'; END IF;
  IF (to_jsonb(v_c)->>p_attr) IS NOT NULL THEN RAISE EXCEPTION 'Este atributo já foi rolado.'; END IF;
  v_roll := 1+floor(random()*20)::int;
  v_pen := public.attribute_penalty(v_c.class_id,p_attr);
  v_val := greatest(1,v_roll-v_pen);
  UPDATE public.characters SET
    forca=CASE WHEN p_attr='forca' THEN v_val ELSE forca END,
    defesa=CASE WHEN p_attr='defesa' THEN v_val ELSE defesa END,
    agilidade=CASE WHEN p_attr='agilidade' THEN v_val ELSE agilidade END,
    pericia=CASE WHEN p_attr='pericia' THEN v_val ELSE pericia END,
    percepcao=CASE WHEN p_attr='percepcao' THEN v_val ELSE percepcao END
  WHERE id=v_c.id;
  RETURN jsonb_build_object('roll',v_roll,'penalty',v_pen,'value',v_val);
END $$;
REVOKE EXECUTE ON FUNCTION public.roll_attribute(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.roll_attribute(uuid,text) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.guest_action(p_hash text,p_action text,p_data jsonb DEFAULT '{}'::jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_uid uuid; v_room public.campaigns; v_result jsonb; BEGIN
SELECT id INTO v_uid FROM public.guest_sessions WHERE token_hash=p_hash AND expires_at>now(); IF v_uid IS NULL THEN RAISE EXCEPTION 'Sessão de convidado encerrada. Entre novamente como convidado.'; END IF;
PERFORM set_config('request.jwt.claim.sub',v_uid::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',v_uid,'role','authenticated')::text,true);
CASE p_action
WHEN 'identity' THEN RETURN jsonb_build_object('id',v_uid);
WHEN 'end' THEN UPDATE public.guest_sessions SET expires_at=now() WHERE id=v_uid; RETURN 'true'::jsonb;
WHEN 'characters' THEN SELECT coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) INTO v_result FROM (SELECT id,name,class_id,hp,mana,coins,clan,forca,defesa,agilidade,pericia,percepcao FROM public.characters WHERE user_id=v_uid ORDER BY created_at DESC LIMIT 100) t; RETURN v_result;
WHEN 'attr_roll' THEN RETURN public.roll_attribute((p_data->>'characterId')::uuid,p_data->>'attr');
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
WHEN 'item_add' THEN RETURN to_jsonb(public.add_item((p_data->>'id')::uuid,p_data->>'name'));
WHEN 'item_give' THEN PERFORM public.give_item((p_data->>'itemId')::uuid,(p_data->>'playerId')::uuid); RETURN 'true'::jsonb;
WHEN 'item_delete' THEN PERFORM public.delete_item((p_data->>'itemId')::uuid); RETURN 'true'::jsonb;
WHEN 'vitals' THEN RETURN to_jsonb(public.adjust_vitals((p_data->>'playerId')::uuid,p_data->>'stat',(p_data->>'delta')::int));
WHEN 'roll' THEN RETURN public.roll_dice((p_data->>'id')::uuid,(p_data->>'dice')::int,(p_data->>'sides')::int);
WHEN 'campaigns' THEN SELECT coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) INTO v_result FROM (SELECT id,name,code,master_id,created_at FROM public.campaigns WHERE id IN (SELECT public.my_campaign_ids()) ORDER BY created_at DESC LIMIT 100) t; RETURN v_result;
WHEN 'room' THEN SELECT * INTO v_room FROM public.campaigns WHERE id=(p_data->>'id')::uuid AND id IN (SELECT public.my_campaign_ids()); IF NOT FOUND THEN RAISE EXCEPTION 'Campanha não encontrada ou sem acesso.'; END IF; SELECT coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) INTO v_result FROM (SELECT id,user_id,character_name,class_id,hp,mana,clan,backstory FROM public.campaign_players WHERE campaign_id=v_room.id ORDER BY joined_at LIMIT 6) t; RETURN jsonb_build_object('id',v_room.id,'name',v_room.name,'code',v_room.code,'master_id',v_room.master_id,'players',v_result,'isMaster',v_room.master_id=v_uid) || public.room_state(v_room.id);
ELSE RAISE EXCEPTION 'Ação inválida.'; END CASE; END $$;
REVOKE ALL ON FUNCTION public.guest_action(text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.guest_action(text,text,jsonb) TO service_role;