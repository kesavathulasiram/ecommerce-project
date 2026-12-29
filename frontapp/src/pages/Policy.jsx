import { Link } from "react-router-dom";
import { BUSINESS, BUSINESS_LABELS, POLICIES_APPROVED } from "../config/business";

import "../styles/pages.css";

/*
 * Policy pages for SKP SHOPPING.
 *
 * The shop rules described here match what the backend really does (7 day return window counted from delivery,
 * cancellation while an order is Placed or awaiting payment, unpaid online orders released after 30 minutes,
 * refunds to the original payment method, server-side prices). If you change a backend setting, change the text here.
 *
 * Text such as {{email}} is replaced with the owner's business details (config/business.js). A detail that has not been
 * provided is shown as a highlighted "needs your approval" marker. Each page also lists the decisions the owner must approve.
 * This is a good-faith template, NOT legal advice: have a lawyer review it before relying on it.
 */
const PAGES = {
  about: {
    title: "About SKP SHOPPING",
    intro: "A simple, trustworthy place to shop online.",
    approval: ["Business name and contact details", "The wording of the promises under \"What we stand for\""],
    sections: [
      ["Who we are", ["SKP SHOPPING is an online store operated by {{legalName}}. You can browse products by category, search and sort them, read ratings and reviews from other customers, save favourites to a wishlist and buy with Cash on Delivery or secure online payment."]],
      ["What we stand for", ["Clear prices: the price you pay is calculated on our server from the current product price, any coupon you apply and the delivery charge, and is shown before you confirm.", "Honest stock: items are reserved for you when you order, and a product that is out of stock cannot be ordered.", "Secure payments: online payments are processed by Razorpay; we never see or store your card, UPI or bank details.", "Real reviews: ratings and reviews on a product come from the customers who wrote them."]],
      ["Contact", ["{{address}}", "Email: {{email}}   Phone: {{phone}}", "You can also write to us from the Contact Us page."]],
    ],
  },
  privacy: {
    title: "Privacy Policy",
    intro: "How SKP SHOPPING collects, uses and protects your information.",
    approval: ["Data retention periods (section \"How long we keep data\")", "Grievance Officer details", "The list of service providers, if you change any of them", "Review by a lawyer for the Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000"],
    sections: [
      ["Who is responsible", ["{{legalName}} ({{address}}) runs SKP SHOPPING and decides how your personal data is used. Contact: {{email}}."]],
      ["What we collect", ["Account details: name, email address, password (stored only as a one-way hash), and optionally a mobile number.", "Shopping details: delivery addresses, cart, wishlist, orders, coupon use, returns, refunds and support messages, and reviews you choose to write.", "Technical details: your IP address is used briefly for security limits such as login and registration attempts.", "Location: only if you press \"Use my current location\" at checkout. Your browser asks for your permission, sends your position once, and we use it only to look up an address for the form. We do not track you, and the coordinates are not stored or logged. You can always type the address instead."]],
      ["Why we use it", ["To create and secure your account, verify your email and mobile number, deliver orders, take payments and issue refunds, send order and account emails, handle returns and support, prevent fraud and abuse, and meet legal and tax obligations."]],
      ["Who we share it with", ["Only providers that are needed to run the shop: Razorpay (payments and refunds), our email provider (Gmail SMTP) for account and order emails, MSG91 for SMS verification codes, and OpenStreetMap Nominatim for the address lookup you request. Your delivery details are used by delivery partners to deliver your order. We do not sell your personal data."]],
      ["Cookies and browser storage", ["We use one secure, HttpOnly cookie to keep you signed in (the refresh token). Your name and role are kept in your browser storage so the page can greet you. We do not use advertising cookies."]],
      ["How long we keep data", ["{{retention}}"]],
      ["Your rights", ["You can view and update your profile and addresses in your account. You may ask us to correct or delete your data, or to withdraw consent, by writing to {{email}}. Some records (for example invoices and order history) may have to be kept for legal or tax reasons."]],
      ["Children", ["SKP SHOPPING is meant for adults. Do not create an account if you are under 18 without a parent or guardian."]],
      ["Security", ["Passwords are hashed, access tokens are short-lived, verification and reset links work once and expire, and payment confirmations are verified on our server. No system is perfectly secure, so please use a strong, unique password."]],
      ["Grievances", ["Grievance Officer: {{grievanceName}}, {{grievanceEmail}}. We aim to acknowledge complaints within 48 hours and resolve them within one month."]],
      ["Changes", ["We may update this policy. The version on this page is the current one."]],
    ],
  },
  terms: {
    title: "Terms and Conditions",
    intro: "Please read these terms before using SKP SHOPPING.",
    approval: ["Governing law and courts (section \"Governing law\")", "The limitation of liability wording", "Review by a lawyer before launch"],
    sections: [
      ["Using the website", ["By using SKP SHOPPING you agree to these terms. You must be at least 18, or use the site with a parent or guardian. Give correct information, keep your password private, and tell us if you think your account was misused. Do not misuse the site, try to bypass its security, or place orders you do not intend to pay for."]],
      ["Accounts", ["We may require email verification (and mobile verification) before you can sign in or order. We may suspend accounts that break these terms or are used for fraud."]],
      ["Products and prices", ["Prices are in Indian rupees (INR). The price charged is always the price held on our server at the time you place the order, whatever a page in your browser showed. Product photos are illustrative. If a price or description is wrong we may cancel the affected order and refund you in full."]],
      ["Placing an order", ["For Cash on Delivery, an order is accepted when you place it. For online payment, the order is reserved for you while payment is pending and is confirmed only after the payment is verified. An unpaid online order is released automatically after 30 minutes and its stock and coupon are returned. You will receive an email about your order."]],
      ["Payments", ["Online payments are processed by Razorpay and are subject to its terms. We never store your card or UPI details. A payment that is debited but could not be matched to a live order is refunded to the original payment method."]],
      ["Coupons", ["Coupons have their own conditions (minimum order, validity, usage limits, per-customer limit) shown when applied. They cannot be exchanged for cash or combined unless stated, and we may withdraw a coupon that is misused."]],
      ["Cancellations, returns and refunds", ["See the Shipping Policy and the Return and Refund Policy, which form part of these terms."]],
      ["Intellectual property", ["The SKP SHOPPING name, logo and site content belong to {{legalName}} or its licensors. Do not copy them without permission. Product names and images belong to their owners."]],
      ["Limitation of liability", ["To the extent the law allows, our liability for any order is limited to the amount you paid for it. We are not liable for delays or failures caused by events beyond our reasonable control."]],
      ["Governing law", ["These terms are governed by the laws of India. Courts at {{jurisdiction}} have jurisdiction, subject to your rights under consumer law."]],
      ["Contact", ["{{legalName}}, {{address}}. Email: {{email}}. GSTIN: {{gstin}}."]],
      ["Changes", ["We may update these terms. Orders are governed by the terms current when you placed them."]],
    ],
  },
  shipping: {
    title: "Shipping Policy",
    intro: "How and where SKP SHOPPING delivers.",
    approval: ["Delivery time estimates", "Delivery charges and the free-delivery threshold (these are set by the SHIPPING_FEE and FREE_SHIPPING_OVER server settings)", "Delivery partners and serviceable areas"],
    sections: [
      ["Where we deliver", ["We deliver within India to valid addresses. Enter a correct house or street, city, state and 6 digit pincode at checkout. We cannot deliver to an incomplete address."]],
      ["Delivery time", ["{{deliveryTime}}"]],
      ["Delivery charges", ["Any delivery charge is calculated on the server and shown in your order summary before you pay. If the summary shows FREE, no delivery charge applies to that order."]],
      ["Tracking your order", ["Your order moves through Placed, Shipped and Delivered. You can see each step with its date on the order page and you receive an email for each update."]],
      ["Cancelling before shipping", ["You can cancel an order yourself while it is Placed or still waiting for payment. Once it is Shipped it can no longer be cancelled, but you can return it after delivery under the Return and Refund Policy. If you paid online, a cancelled order is refunded automatically."]],
      ["Delivery problems", ["If your order is late, does not arrive, or arrives damaged, write to us from the Contact Us page with your order number. Please check the parcel on delivery and tell us within 48 hours about visible damage."]],
    ],
  },
  returns: {
    title: "Return and Refund Policy",
    intro: "Changed your mind or got the wrong item? Here is how returns and refunds work.",
    approval: ["Items excluded from returns (section \"Items we cannot take back\")", "Refund timelines", "Who pays return shipping", "Whether refunds for Cash on Delivery orders are by bank transfer or UPI"],
    sections: [
      ["Return window", ["You can request a return or a replacement within 7 days of delivery. The 7 days are counted from the date the order was marked Delivered, and the request is made from your order page."]],
      ["How it works", ["1) Open the delivered order and choose Return or Replacement, choose a reason. 2) We review the request and approve or decline it, and you are notified by email and in your account. 3) We receive the item. 4) We refund you, or send the replacement. The status of each step is visible on your order page."]],
      ["Refunds", ["Online payments are refunded to the original payment method through Razorpay, normally within {{refundTime}} after the refund is issued; the exact time depends on your bank or card issuer.", "For Cash on Delivery orders, we pay the refund by a method we agree with you (for example bank transfer or UPI) and mark it as paid in your order status."]],
      ["Cancelled orders", ["If you cancel an order you already paid for online, or if we cancel it, the full amount is refunded automatically to the original payment method."]],
      ["Items we cannot take back", ["{{exclusions}}"]],
      ["Wrong, damaged or defective items", ["If your item is wrong, damaged or defective, choose Return or Replacement and describe the problem. Please keep the original packaging."]],
      ["Return shipping", ["{{returnShipping}}"]],
    ],
  },
};

/** Defaults the owner must approve. They are shown highlighted so nothing is silently assumed. */
const DECISIONS = {
  retention: "We keep account and order data while your account is active and for as long afterwards as the law requires for tax and accounting records. Support messages are kept for as long as needed to resolve them. (Proposed text: the owner must approve the actual periods.)",
  deliveryTime: "Delivery usually takes a few working days after the order is shipped, depending on your location. (Proposed text: the owner must approve a real estimate.)",
  refundTime: "5 to 7 working days",
  exclusions: "Items that were used, damaged by the customer, or returned without their original contents or packaging may be declined. (Proposed text: the owner must approve the exclusions, for example for hygiene or personalised items.)",
  returnShipping: "If the item is wrong, damaged or defective we arrange the pickup at no cost to you. For other returns, the cost of return shipping is decided by the owner. (Proposed text: the owner must approve this.)",
};
const DECISION_KEYS = Object.keys(DECISIONS);

const Pending = ({ label }) => (
  <mark className="ec-pending" title="Needs the store owner's approval before launch">⚠ {label} - needs your approval</mark>
);

/** Replaces {{token}} with the owner's business detail, an approval-needed default, or a highlighted marker. */
const fill = (text) =>
  text.split(/(\{\{\w+\}\})/g).map((part, i) => {
    const m = part.match(/^\{\{(\w+)\}\}$/);
    if (!m) return part;
    const key = m[1];
    if (DECISION_KEYS.includes(key)) {
      return <span key={i}>{DECISIONS[key]}{POLICIES_APPROVED ? null : <Pending label="Policy decision" />}</span>;
    }
    return BUSINESS[key] ? <span key={i}>{BUSINESS[key]}</span> : <Pending key={i} label={BUSINESS_LABELS[key] || key} />;
  });

const Policy = ({ page }) => {
  const content = PAGES[page];

  return (
    <div className="ec-page">
      <div className="ec-container ec-narrow">
        <div className="ec-page-head">
          <div>
            <h1>{content.title}</h1>
            <p>{content.intro}</p>
          </div>
        </div>

        {!POLICIES_APPROVED && (
          <div className="ec-alert ec-alert-info" role="note">
            <strong>Draft - not yet approved by the store owner.</strong> Items needing approval:
            <ul>
              {content.approval.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <article className="ec-card ec-card-pad ec-prose">
          {content.sections.map(([heading, paragraphs]) => (
            <section key={heading}>
              <h3>{heading}</h3>
              {paragraphs.map((text) => (
                <p key={text}>{fill(text)}</p>
              ))}
            </section>
          ))}

          <p>
            Questions? <Link to="/contact" className="ec-link">Contact us</Link>.
          </p>
        </article>
      </div>
    </div>
  );
};

export default Policy;
