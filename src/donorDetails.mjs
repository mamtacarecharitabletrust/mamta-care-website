export const donorFields = [
  { name: "full_name", label: "Full name", autoComplete: "name", placeholder: "Full name" },
  { name: "phone", label: "Contact number", type: "tel", autoComplete: "tel", placeholder: "10-digit mobile number" },
  { name: "email", label: "Email address", type: "email", autoComplete: "email", placeholder: "name@example.com" },
  { name: "gender", label: "Gender", placeholder: "Select gender", options: ["FEMALE", "MALE"] },
  { name: "city", label: "City", autoComplete: "address-level2", placeholder: "e.g. Guntur" },
  { name: "hair_type", label: "Hair type", placeholder: "Select hair type", options: ["STRAIGHT", "CURLY", "WAVY", "COILY", "MIXED/COMBINATION"] },
  { name: "guidance", label: "Need guidance on cutting and packing?", options: ["YES", "ALREADY AWARE"], optionLabels: { YES: "Yes, please guide me", "ALREADY AWARE": "Already aware" } },
  { name: "readiness", label: "Donation readiness", options: ["planning to donate", "Already cut and ready to donate", "Need guidance before cutting"], optionLabels: { "planning to donate": "Planning to donate" } },
  { name: "referral_source", label: "How did you hear about Mamta Care?", options: ["INSTAGRAM", "FACEBOOK", "WHATSAPP", "FRIENDS/FAMILY"] },
];

function mobileDigits(value) {
  const compact = value.replace(/[\s()-]/g, "");
  return compact.replace(/^\+?91(?=\d{10}$)/, "");
}

export function checkDonorDetails(values) {
  const details = {};
  const errors = {};
  for (const { name, label, options } of donorFields) {
    const value = (values[name] ?? "").trim();
    details[name] = name === "phone" ? mobileDigits(value) : value;
    if (!value) {
      errors[name] = options ? "Select an option." : `Enter your ${label.toLowerCase()}.`;
    } else if (name === "full_name" && value.length < 2) {
      errors[name] = "Enter at least two characters for your full name.";
    } else if (name === "phone" && !/^\d{10}$/.test(details.phone)) {
      errors[name] = "Enter a 10-digit Indian mobile number. You can include +91.";
    } else if (name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      errors[name] = "Enter an email address in the format name@example.com.";
    }
  }
  return { details, errors };
}
