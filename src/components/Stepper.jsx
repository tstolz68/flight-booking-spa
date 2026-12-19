export const STEPS = [
  { id: 'search', label: 'Search' },
  { id: 'results', label: 'Select flight' },
  { id: 'passengers', label: 'Passengers' },
  { id: 'confirmation', label: 'Confirmation' },
];

export default function Stepper({ currentStep }) {
  const currentIndex = STEPS.findIndex((step) => step.id === currentStep);

  return (
    <nav aria-label="Booking progress">
      <ol className="stepper">
        {STEPS.map((step, index) => {
          const status = index < currentIndex ? 'complete' : index === currentIndex ? 'current' : 'upcoming';
          return (
            <li
              key={step.id}
              className={`stepper-step stepper-step--${status}`}
              aria-current={status === 'current' ? 'step' : undefined}
            >
              <span className="stepper-number" aria-hidden="true">
                {index + 1}
              </span>
              {step.label}
              {status === 'complete' && <span className="visually-hidden"> (completed)</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
