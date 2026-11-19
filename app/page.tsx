const milestones = [
  "Tell us the area, time, doctor, or specialty you need.",
  "See fictional clinics and genuinely open demo slots.",
  "Choose a slot and receive a saved booking reference."
];

export default function Home() {
  return (
    <main>
      <p className="eyebrow">MediCore prototype</p>
      <h1>Find a nearby doctor when time matters.</h1>
      <p className="intro">
        This starter is the fictional scheduling demo for MediCore. It will help patients find an open
        clinic slot quickly; it is not medical advice or a real booking service.
      </p>
      <section aria-labelledby="next-heading">
        <h2 id="next-heading">What the prototype will demonstrate</h2>
        <ol>
          {milestones.map((milestone) => (
            <li key={milestone}>{milestone}</li>
          ))}
        </ol>
      </section>
      <p className="status">
        Milestone 1: starter application ready. Scheduling, fictional data, and booking confirmation are
        planned next.
      </p>
    </main>
  );
}
