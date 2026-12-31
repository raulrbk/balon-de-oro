import type { ReactNode } from 'react'
import { Link } from 'react-router'

const CONTACT = 'balondeoro.pachanga@gmail.com'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  )
}

/** Google exige esta página para publicar su botón. Se amplía con cada módulo que guarde algo nuevo */
export default function PrivacyPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl">Privacidad</h1>
        <p>Balón de Oro es un proyecto personal para grupos de amigos que juegan al fútbol.</p>
        <p>Última actualización: 30 de diciembre de 2026.</p>
      </header>

      <Section title="Qué guardamos">
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>Tu email y las fechas en que entras.</li>
          <li>
            En cada grupo, el nombre que escribes, tu posición, tu foto si la pones y si eres admin.
          </li>
          <li>
            De quien juega sin cuenta, el nombre, la posición y la foto que ponga un admin. Esa
            persona puede pedir que se borren.
          </li>
          <li>
            Si entras con Google, también el nombre y la foto de tu cuenta, que Google nos envía. No
            vemos tu contraseña ni tus correos.
          </li>
        </ul>
        <p>
          Tu navegador guarda la sesión para que no tengas que entrar cada vez. No usamos cookies de
          publicidad ni de seguimiento.
        </p>
      </Section>

      <Section title="Para qué lo usamos">
        <p>
          Solo para que entres en tu cuenta y la app funcione. No vendemos tus datos ni los usamos
          para publicidad.
        </p>
      </Section>

      <Section title="Quién lo ve">
        <p>
          Tu nombre, tu posición y tu foto los ven las personas de tus grupos, y nadie más. Tu email
          no se enseña a los demás. Quien tenga un enlace de invitación solo ve el nombre del grupo
          hasta que se une.
        </p>
      </Section>

      <Section title="Las fotos">
        <p>
          El fondo se quita en tu propio móvil. Solo se sube el resultado, reducido y sin los datos
          ocultos de la foto, como el lugar donde se hizo. Puedes cambiarla o quitarla cuando
          quieras, y al hacerlo se borra la anterior.
        </p>
      </Section>

      <Section title="Quién interviene">
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>
            Supabase guarda las cuentas, los grupos y las fotos en servidores de Fráncfort, en
            Alemania.
          </li>
          <li>Vercel publica la web.</li>
          <li>Google gestiona su botón de entrar y envía los emails con el código, desde Gmail.</li>
        </ul>
        <p>
          Estos servicios también registran datos técnicos, como la dirección IP, por seguridad y
          para poder funcionar.
        </p>
      </Section>

      <Section title="Cuánto tiempo y cómo borrarlo">
        <p>
          Guardamos tu cuenta hasta que nos pidas borrarla. Si sales de un grupo, tu nombre se queda
          en su historial. Para ver, corregir o borrar tus datos, escribe a{' '}
          <a href={`mailto:${CONTACT}`} className="font-bold underline underline-offset-4">
            {CONTACT}
          </a>
          . Si crees que no los tratamos bien, puedes reclamar ante la autoridad de protección de
          datos de tu país.
        </p>
      </Section>

      <Link
        to="/"
        className="flex min-h-12 items-center justify-center rounded-control border-2 border-white font-bold"
      >
        Volver al inicio
      </Link>
    </main>
  )
}
