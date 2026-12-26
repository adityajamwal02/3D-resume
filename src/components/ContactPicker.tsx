import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness as Linkedin,
  CalendarDays,
} from "lucide-react";
import { useState } from "react";
import "./contact-picker.css";

const linkedinURL = "https://www.linkedin.com/in/adityajamwal02/";

const topics = [
  {
    name: "An engineering role or challenge",
    note: "Tell me what you are building and where I could help.",
    action: "Connect on LinkedIn",
    href: linkedinURL,
    Icon: Linkedin,
  },
  {
    name: "A brand collaboration",
    note: "Share your product, audience, and goals.",
    action: "Discuss it on LinkedIn",
    href: linkedinURL,
    Icon: Linkedin,
    more: { label: "See post formats", href: "#collaboration-formats-title" },
  },
  {
    name: "Career guidance",
    note: "Pick a 1:1 session and bring your questions.",
    action: "Book a conversation",
    href: "https://topmate.io/adityajamwal",
    Icon: CalendarDays,
  },
];

/** Points each visitor to the right place for what they want to talk about. */
export default function ContactPicker() {
  const [selected, setSelected] = useState(0);

  return (
    <div className="contact-picker">
      <h3 id="contact-picker-title">What's on your mind?</h3>
      <div
        className="contact-topics"
        role="group"
        aria-labelledby="contact-picker-title"
      >
        {topics.map((topic, index) => (
          <button
            key={topic.name}
            type="button"
            aria-pressed={selected === index}
            aria-controls="contact-next-step"
            onClick={() => setSelected(index)}
          >
            {topic.name}
          </button>
        ))}
      </div>
      <div
        className="contact-next-step"
        id="contact-next-step"
        aria-live="polite"
      >
        {/* All three share one space, so switching never moves the page. */}
        {topics.map(({ name, note, action, href, Icon, more }, index) => (
          <div key={name} data-active={selected === index}>
            <p>{note}</p>
            <div className="contact-actions">
              <a
                className="button contact-primary"
                href={href}
                target="_blank"
                rel="noreferrer"
              >
                <Icon size={18} aria-hidden="true" /> {action}{" "}
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              {more && (
                <a className="text-link" href={more.href}>
                  {more.label} <ArrowRight size={16} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
