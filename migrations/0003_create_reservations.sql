-- up
-- El enlace para cancelar (`cancel_token_hash`) y el correo (`email_status`)
-- agregan sus columnas en su propia migración.
CREATE TABLE reservations (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reference text NOT NULL UNIQUE CHECK (length(reference) = 6),
  -- Día y hora locales de París, sin conversión.
  date date NOT NULL,
  time time NOT NULL,
  party_size integer NOT NULL CHECK (party_size >= 1),
  name text NOT NULL,
  email text,
  phone text NOT NULL,
  source text NOT NULL CHECK (source IN ('online', 'phone')),
  status text NOT NULL DEFAULT 'booked'
    CHECK (status IN ('booked', 'arrived', 'no_show', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- El correo solo es opcional en las reservas por teléfono.
  CHECK (source = 'phone' OR email IS NOT NULL)
);

CREATE INDEX reservations_date_time_idx ON reservations (date, time);

-- down
DROP TABLE reservations;
