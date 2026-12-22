import { useRef, useState, type PointerEvent } from 'react';
import { Building2, CircleCheck, Stethoscope } from 'lucide-react';

const steps = [
  {
    title: 'The clinic sends it',
    status: 'pending',
    text: 'Record the visit, choose the receiving hospital and set the priority: normal, urgent or emergency.',
    lane: 'Clinic',
    icon: Stethoscope,
    label: 'Appointment',
    value: 'Waiting for the hospital',
    action: 'Accept and book'
  },
  {
    title: 'The hospital answers',
    status: 'accepted',
    text: 'Accept and book the appointment in one step, or decline and record the reason.',
    lane: 'Hospital',
    icon: Building2,
    label: 'Appointment',
    value: 'Thursday, 10:00 AM',
    action: 'Mark as treated'
  },
  {
    title: 'The patient is treated',
    status: 'completed',
    text: 'Save treatment notes on the referral as you mark it complete. Both teams see the new status.',
    lane: 'Complete',
    icon: CircleCheck,
    label: 'Treatment notes',
    value: 'Saved on the referral',
    action: 'Start again'
  }
];

type Props = { track: (event: string, params: Record<string, string>) => void };

/** A sample referral visitors can move through its three states by button, by step title or by dragging. */
export default function ReferralDemo({ track }: Props) {
  const [step, setStep] = useState(0);
  const ticket = useRef<HTMLElement>(null);
  const drag = useRef<{ x: number; lane: number } | null>(null);
  const current = steps[step];

  const go = (next: number) => {
    if (next === step) return;
    setStep(next);
    track('demo_step', { status: steps[next].status });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lean = next > step ? 2.5 : -2.5;
    ticket.current?.animate(
      [{ rotate: '0deg' }, { rotate: `${lean}deg`, offset: 0.3 }, { rotate: `${-lean / 3}deg`, offset: 0.7 }, { rotate: '0deg' }],
      { duration: 650, easing: 'ease-out' }
    );
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    const lanes = event.currentTarget.parentElement!.querySelectorAll<HTMLElement>('.demo-lane');
    const lane = lanes[1].offsetLeft - lanes[0].offsetLeft;
    // Lanes sit side by side on wide screens only.
    if (event.button !== 0 || lane <= 0 || (event.target as Element).closest('button')) return;
    drag.current = { x: event.clientX, lane };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = '';
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!drag.current) return;
    const { x, lane } = drag.current;
    const offset = Math.min((2 - step) * lane, Math.max(-step * lane, event.clientX - x));
    event.currentTarget.style.setProperty('--drag', `${offset}px`);
  };

  const endDrag = (event: PointerEvent<HTMLElement>) => {
    if (!drag.current) return;
    const { x, lane } = drag.current;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
    event.currentTarget.style.removeProperty('--drag');
    if (event.type === 'pointerup') {
      go(Math.min(2, Math.max(0, step + Math.round((event.clientX - x) / lane))));
    }
  };

  return (
    <div className="demo">
      <ol>
        {steps.map(({ title, status, text }, index) => (
          <li key={title} className={index <= step ? 'reached' : undefined}>
            <span className={`status ${status}`}>{status}</span>
            <h3>
              <button type="button" aria-current={index === step ? 'step' : undefined} onClick={() => go(index)}>
                {title}
              </button>
            </h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>

      <div className="demo-board">
        {steps.map(({ lane, icon: Icon }) => (
          <div key={lane} className="demo-lane" aria-hidden="true">
            <Icon size={22} />
            {lane}
          </div>
        ))}
        <article
          ref={ticket}
          className="demo-ticket"
          data-step={step}
          aria-label="Sample referral you can try"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <header>
            <strong>Sample referral</strong>
            <span className={`status ${current.status}`} role="status">
              {current.status}
            </span>
          </header>
          <dl>
            <div>
              <dt>Reason</dt>
              <dd>Cardiology consultation</dd>
            </div>
            <div>
              <dt>Priority</dt>
              <dd>Urgent</dd>
            </div>
            <div>
              <dt>{current.label}</dt>
              <dd key={step} className="demo-new">
                {current.value}
              </dd>
            </div>
          </dl>
          <button type="button" className="btn-primary" onClick={() => go((step + 1) % steps.length)}>
            {current.action}
          </button>
        </article>
      </div>
    </div>
  );
}
