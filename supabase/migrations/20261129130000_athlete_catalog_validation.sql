CREATE OR REPLACE FUNCTION start_athlete_race(p_code TEXT, p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_seat INTEGER;
  v_room_game TEXT;
  v_room_status TEXT;
  v_players JSONB;
  v_player_count INTEGER;
  v_state JSONB;
BEGIN
  v_seat := room_player_seat(p_code, p_token);
  IF v_seat IS DISTINCT FROM 0 THEN
    RAISE EXCEPTION 'Seul le chef de salle peut lancer la course';
  END IF;

  SELECT game_type, status
  INTO v_room_game, v_room_status
  FROM rooms
  WHERE code = upper(p_code)
  FOR UPDATE;

  IF NOT FOUND OR v_room_game <> 'athletes' OR v_room_status <> 'playing' THEN
    RAISE EXCEPTION 'Cette salle ne peut pas lancer une course';
  END IF;

  SELECT
    jsonb_agg(
      jsonb_build_object(
        'seat', seat,
        'pseudo', pseudo,
        'athlete', athlete_id,
        'position', 0,
        'finishRank', NULL,
        'bronze', 0
      ) ORDER BY seat
    ),
    count(*)::INTEGER
  INTO v_players, v_player_count
  FROM room_players
  WHERE room_code = upper(p_code);

  IF v_player_count NOT BETWEEN 2 AND 4 THEN
    RAISE EXCEPTION 'La course nécessite de 2 à 4 joueurs';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM room_players
    WHERE room_code = upper(p_code)
      AND (
        athlete_id IS NULL
        OR athlete_id <> ALL (
          ARRAY[
            'alchimiste',
            'baba-yaga',
            'banane',
            'bouche',
            'captaine-passe',
            'centaure',
            'chenille',
            'cinquieme-roue',
            'coach',
            'dirigeable',
            'docteur-fusee',
            'duelliste',
            'endormimie',
            'genie',
            'gros-bebe',
            'gros-fetard',
            'grouille-grenouille',
            'guy-bolles',
            'hyenarquoise',
            'hypnotiseur',
            'imichateur',
            'jumeau',
            'larbin',
            'lievrapide',
            'magicien',
            'marchand-deambulant',
            'oeuf',
            'poisson-ventouse',
            'pompon',
            'romantique',
            'sac-a-puces',
            'sisyphe',
            'slime',
            'tatillon',
            'tong',
            'tremplin-devin'
          ]::TEXT[]
        )
      )
  ) THEN
    RAISE EXCEPTION 'Chaque joueur doit choisir un athlète valide';
  END IF;

  SELECT state INTO v_state
  FROM athlete_races
  WHERE room_code = upper(p_code)
  FOR UPDATE;

  IF NOT FOUND THEN
    v_state := jsonb_build_object(
      'phase', 'playing',
      'turnSeat', (v_players->0->>'seat')::INTEGER,
      'racers', v_players,
      'events', jsonb_build_array('La course commence !'),
      'revision', 1
    );

    INSERT INTO athlete_races (room_code, state)
    VALUES (upper(p_code), v_state);
  END IF;

  RETURN v_state;
END;
$$;
