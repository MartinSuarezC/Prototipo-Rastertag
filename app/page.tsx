import { AppPrototype } from "@/components/app-prototype/AppPrototype";

export default function Home() {
  return (
    <>
      <a href="#main" className="skip-link">Saltar al contenido</a>
      <main id="main" className="app-main" tabIndex={-1}>
        <AppPrototype />
      </main>
    </>
  );
}
