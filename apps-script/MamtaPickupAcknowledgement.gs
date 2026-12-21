// Run from the existing donor communications project using its authorised account.
// Set MC_PICKUP_RELAY_BEARER to the existing communications relay bearer in Script Properties.
function mcPickupRelay_(token, message) {
  const response = UrlFetchApp.fetch('https://mamta-donor-desk-launch-new.bharathairseva-in.workers.dev/mcx/relay', {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(message),
    headers: { Authorization: token }, followRedirects: false, muteHttpExceptions: true
  });
  if (response.getResponseCode() !== 200) throw Error('Pickup acknowledgement relay unavailable.');
  return JSON.parse(response.getContentText());
}

function mcPickupMessage_(job) {
  if (!['staff','volunteer'].includes(job.channel) || !/^[^\s,;<>@]+@[^\s,;<>@]+\.[^\s,;<>@]+$/.test(job.recipient)
      || !job.registration || /[\r\n]/.test(job.registration) || !Number.isSafeInteger(job.collected_at) || job.collected_at <= 0)
    throw Error('Invalid pickup record.');
  const collector = job.channel === 'staff' ? 'staff member' : 'volunteer';
  const when = Utilities.formatDate(new Date(job.collected_at * 1000), 'Asia/Kolkata', 'dd MMM yyyy, hh:mm a');
  return {
    to: job.recipient, name: 'Mamta Care Charitable Trust',
    subject: 'Mamta Care has collected your hair donation',
    body: 'Dear donor,\n\nA Mamta Care ' + collector + ' confirmed collecting your hair donation on ' + when +
      ' IST. Your registration number is ' + job.registration + '.\n\nThank you for donating your hair to support our wig assistance programme. Please keep this email as your handover acknowledgement.\n\nMamta Care Charitable Trust'
  };
}

function mcSendConfirmedPickup() {
  const token = PropertiesService.getScriptProperties().getProperty('MC_PICKUP_RELAY_BEARER');
  if (!token || MailApp.getRemainingDailyQuota() < 1) return;
  const job = mcPickupRelay_(token, {op:'pickup-pull'}).job;
  if (!job) return;
  let state = 'FAILED';
  try {
    const mail = mcPickupMessage_(job);
    state = 'UNKNOWN';
    MailApp.sendEmail(mail);
    state = 'SENT';
  } finally {
    if (!mcPickupRelay_(token, {op:'pickup-finish',id:job.id,state:state}).ok)
      throw Error('Check the pickup acknowledgement ledger before resending.');
  }
}
