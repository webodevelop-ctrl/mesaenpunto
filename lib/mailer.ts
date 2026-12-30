import nodemailer from "nodemailer";
import { guestsLabel, longDayLabel } from "./day-service.ts";
import { type Reservation, setEmailStatus } from "./reservations.ts";
import { RESTAURANT_ADDRESS, RESTAURANT_PHONE } from "./restaurant.ts";

type Mail = { subject: string; text: string; html: string };

const ADDRESS = `${RESTAURANT_ADDRESS.street}, ${RESTAURANT_ADDRESS.city}`;
const TIMEOUT_MS = 10_000;

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

function siteUrl(): string {
  const url = process.env.SITE_URL;
  if (url) return url.replace(/\/+$/, "");
  // En producción, un enlace a localhost no le serviría a nadie.
  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta la variable de entorno SITE_URL.");
  }
  return "http://localhost:3000";
}

/** Arma las dos versiones, HTML y de texto, con el mismo contenido. */
function buildMail(
  subject: string,
  reservation: Reservation,
  { title, intro, link }: { title: string; intro: string; link?: string },
): Mail {
  const greeting = `Hola, ${reservation.name}:`;
  const details = [
    ["Día", longDayLabel(reservation.date)],
    ["Horario", reservation.time],
    ["Personas", guestsLabel(reservation.partySize)],
    ["Código", reservation.reference],
    ["Dirección", ADDRESS],
    ["Teléfono", RESTAURANT_PHONE],
  ];

  const text = [
    greeting,
    "",
    intro,
    "",
    ...details.map(([label, value]) => `${label}: ${value}`),
    ...(link ? ["", "Ver o cancelar la reserva:", link] : []),
    "",
    "Chez Lina",
  ].join("\n");

  const rows = details
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 24px 6px 0;color:#4b5068">${label}</td><td style="padding:6px 0;font-weight:600">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  const button = link
    ? `<p style="margin:32px 0 0"><a href="${escapeHtml(link)}" style="display:inline-block;padding:16px 24px;border-radius:10px;background:#1b2eff;color:#ffffff;font-weight:600;text-decoration:none">Ver o cancelar la reserva</a></p>`
    : "";
  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:32px 16px;background:#ffffff;color:#0b0e1f;font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5">
<h1 style="margin:0 0 24px;font-size:32px;line-height:1.1">${title}</h1>
<p style="margin:0">${escapeHtml(greeting)}</p>
<p style="margin:16px 0 24px">${intro}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows}</table>
${button}
<p style="margin:32px 0 0;font-weight:600">Chez Lina</p>
</body></html>`;

  return { subject, text, html };
}

export function confirmationMail(
  reservation: Reservation,
  cancelToken: string,
): Mail {
  const day = longDayLabel(reservation.date);
  return buildMail(
    `[Chez Lina] Tu mesa del ${day} a las ${reservation.time}`,
    reservation,
    {
      title: "Tu mesa está reservada.",
      intro: "Te esperamos. Estos son los datos de tu reserva:",
      link: `${siteUrl()}/reservation/${cancelToken}`,
    },
  );
}

export function cancellationMail(reservation: Reservation): Mail {
  return buildMail("[Chez Lina] Tu reserva está cancelada", reservation, {
    title: "Tu reserva está cancelada.",
    intro: `El restaurante canceló esta reserva. Si tienes dudas, llámanos al ${RESTAURANT_PHONE}.`,
  });
}

/** Devuelve `false` si falta configurar el SMTP: el correo queda en el log. */
async function send(to: string, mail: Mail): Promise<boolean> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM } =
    process.env;
  // Usuario y contraseña pueden faltar: Mailpit no los pide.
  if (!SMTP_HOST || !SMTP_PORT || !MAIL_FROM) {
    console.info(
      `Correo no enviado: falta configurar el SMTP.\nPara: ${to}\nAsunto: ${mail.subject}\n\n${mail.text}`,
    );
    return false;
  }
  const port = Number(SMTP_PORT);
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    ...(SMTP_USER && { auth: { user: SMTP_USER, pass: SMTP_PASSWORD ?? "" } }),
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS,
  });
  await transport.sendMail({
    from: MAIL_FROM,
    // Como objeto, una dirección con comas no se lee como varias.
    to: { name: "", address: to },
    ...mail,
  });
  return true;
}

/**
 * Envía y anota el resultado. Nunca lanza un error: la reserva ya está
 * guardada y sigue siendo válida aunque el correo falle.
 */
async function deliver(
  { id, email }: Reservation,
  build: () => Mail,
): Promise<void> {
  if (!email) return;
  let sent = false;
  try {
    sent = await send(email, build());
  } catch (error) {
    // El mensaje de SMTP puede traer la dirección: solo se registra el código.
    const { code, responseCode } = error as {
      code?: string;
      responseCode?: number;
    };
    console.error(
      `Falló el correo de la reserva ${id}:`,
      code ?? (error as Error).name,
      responseCode ?? "",
    );
  }
  try {
    await setEmailStatus(id, sent ? "sent" : "failed");
  } catch {
    console.error(`No se guardó el estado del correo de la reserva ${id}.`);
  }
}

export const sendConfirmation = (reservation: Reservation, token: string) =>
  deliver(reservation, () => confirmationMail(reservation, token));

export const sendCancellation = (reservation: Reservation) =>
  deliver(reservation, () => cancellationMail(reservation));
