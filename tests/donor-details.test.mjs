import assert from "node:assert/strict";
import test from "node:test";
import { checkDonorDetails, donorFields } from "../src/donorDetails.mjs";

const complete = {
  full_name: "Example Donor", phone: "9123456789", email: "donor@example.org",
  gender: "FEMALE", city: "Mysore", hair_type: "WAVY", guidance: "ALREADY AWARE",
  readiness: "Already cut and ready to donate", referral_source: "INSTAGRAM",
};

test("each missing field is reported by name in form order", () => {
  assert.deepEqual(Object.keys(checkDonorDetails({}).errors), donorFields.map(field => field.name));
  for (const { name } of donorFields) {
    assert.deepEqual(Object.keys(checkDonorDetails({ ...complete, [name]: "  " }).errors), [name]);
  }
});

test("multiple format errors remain independent and clear as corrected", () => {
  const draft = { ...complete, full_name: "A", email: "name@", phone: "91A23456789" };
  assert.deepEqual(Object.keys(checkDonorDetails(draft).errors), ["full_name", "phone", "email"]);
  draft.email = complete.email;
  assert.deepEqual(Object.keys(checkDonorDetails(draft).errors), ["full_name", "phone"]);
  assert.deepEqual(checkDonorDetails(complete).errors, {});
});

test("accepted mobile formats produce the same ten digits for registration", () => {
  for (const phone of ["9123456789", "91234 56789", "+91 91234-56789", "919123456789", "(+91) 9123456789"]) {
    const { errors, details } = checkDonorDetails({ ...complete, phone });
    assert.deepEqual(errors, {});
    assert.equal(details.phone, complete.phone);
  }
  for (const phone of ["+1 9123456789", "91234", "91234567890", "phone 9123456789"]) {
    assert.deepEqual(Object.keys(checkDonorDetails({ ...complete, phone }).errors), ["phone"]);
  }
});

test("valid details retain their registration values and trim surrounding whitespace", () => {
  const visible = { ...complete, full_name: " Example Donor ", city: " Mysore ", email: " donor@example.org " };
  assert.deepEqual(checkDonorDetails(visible), { details: complete, errors: {} });
});
