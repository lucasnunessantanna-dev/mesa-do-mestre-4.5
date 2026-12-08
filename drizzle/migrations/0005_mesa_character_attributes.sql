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