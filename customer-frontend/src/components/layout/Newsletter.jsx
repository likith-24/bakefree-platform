import { ArrowRight } from "lucide-react";
import { useCustomerAppContext } from "../../app/CustomerAppContext.jsx";
export function Newsletter() {
  const { notify } = useCustomerAppContext();
  return (
    <section className="newsletter section-wrap">
      <div>
        <div className="eyebrow">
          <span /> A SWEET LITTLE INBOX TREAT
        </div>
        <h2>
          Good things are <em>rising.</em>
        </h2>
        <p>New flavours, first dibs and little reasons to celebrate.</p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          notify("Thanks for joining the demo sweet list!");
        }}
      >
        <input type="email" required placeholder="Your email address" />
        <button aria-label="Subscribe">
          <ArrowRight />
        </button>
      </form>
    </section>
  );
}
