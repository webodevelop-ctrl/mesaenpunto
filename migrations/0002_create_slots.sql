-- up
CREATE TABLE slots (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Día ISO: 1 es lunes y 7 es domingo.
  weekday smallint NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  -- Hora local de París, sin conversión.
  time time NOT NULL,
  seats integer NOT NULL CHECK (seats >= 0),
  UNIQUE (weekday, time)
);

-- De martes a sábado, 8 horas por día: 40 horarios.
INSERT INTO slots (weekday, time, seats)
SELECT weekday, time::time, 10
FROM generate_series(2, 6) AS weekday
CROSS JOIN unnest(ARRAY[
  '12:00', '12:30', '13:00', '13:30',
  '19:30', '20:00', '20:30', '21:00'
]) AS time
ORDER BY weekday, time;

-- down
DROP TABLE slots;
