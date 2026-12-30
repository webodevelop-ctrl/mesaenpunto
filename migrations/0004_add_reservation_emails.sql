-- up
ALTER TABLE reservations
  -- Solo el hash: el token completo va únicamente en el correo.
  ADD COLUMN cancel_token_hash text UNIQUE,
  -- Resultado del último correo; vacío si no hay correo o aún no se intentó.
  ADD COLUMN email_status text CHECK (email_status IN ('sent', 'failed'));

-- down
ALTER TABLE reservations
  DROP COLUMN email_status,
  DROP COLUMN cancel_token_hash;
