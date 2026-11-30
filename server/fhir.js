/*
 * HL7 FHIR R5 eksporti. Oʻzbekiston Raqamli sogʻliqni saqlash platformasi (DHP) FHIR R5 dan foydalanadi,
 * shuning uchun shifokor yoki DMED bilan almashish shu formatda tayyorlanadi.
 */
const KB = require("../shared/kb.js");
const ENGINE = require("../shared/engine.js");

const SYSTEM = "https://shifoyol.uz/fhir";

function patient(profile) {
  return {
    resourceType: "Patient", id: profile.id,
    name: [{ text: profile.name }],
    ...(profile.sex ? { gender: profile.sex === "f" ? "female" : "male" } : {}),
    ...(profile.birth_date ? { birthDate: profile.birth_date } : {}),
    ...(profile.region ? { address: [{ state: profile.region, district: profile.district || undefined, country: "UZ" }] } : {})
  };
}

function assessmentResources(a, data, profile) {
  const qs = data.result.complaint ? ENGINE.questionsFor(data.result.complaint.id, data.input.profile) : [];
  const answers = data.input.answers || {};
  const qr = {
    resourceType: "QuestionnaireResponse", id: "qr-" + a.id, status: "completed", authored: a.created_at.replace(" ", "T") + "Z",
    questionnaire: `${SYSTEM}/Questionnaire/${data.result.complaint ? data.result.complaint.id : "favqulodda"}|${data.result.kbVersion}`,
    ...(profile ? { subject: { reference: "Patient/" + profile.id } } : {}),
    item: [
      ...(data.input.note ? [{ linkId: "note", text: "Bemor soʻzlari", answer: [{ valueString: data.input.note }] }] : []),
      ...(data.input.emergency || []).map(id => ({ linkId: id, text: KB.EMERGENCY.find(e => e.id === id)?.text, answer: [{ valueBoolean: true }] })),
      ...qs.filter(q => q.id in answers).map(q => ({ linkId: q.id, text: q.text, answer: [answers[q.id] === "?" ? { valueCoding: { system: "http://terminology.hl7.org/CodeSystem/data-absent-reason", code: "asked-unknown", display: "Nomaʼlum" } } : { valueBoolean: answers[q.id] === true }] }))
    ]
  };
  const ra = {
    resourceType: "RiskAssessment", id: "ra-" + a.id, status: "final", occurrenceDateTime: qr.authored,
    ...(profile ? { subject: { reference: "Patient/" + profile.id } } : { subject: { display: "Anonim" } }),
    method: { text: "ShifoYoʻl triaj qoidalari " + data.result.kbVersion },
    basis: [{ reference: "QuestionnaireResponse/" + qr.id }],
    prediction: [{ outcome: { text: data.result.title }, qualitativeRisk: { coding: [{ system: `${SYSTEM}/CodeSystem/triage-level`, code: String(data.result.level), display: data.result.when }] } }],
    note: [{ text: data.result.reasons.join("; ") }, { text: "Bu tashxis emas, faqat yoʻnaltirish." }]
  };
  return [qr, ra];
}

function bundle(resources) {
  return { resourceType: "Bundle", type: "collection", timestamp: new Date().toISOString(), entry: resources.map(r => ({ fullUrl: `urn:uuid:${r.id}`, resource: r })) };
}

module.exports = { patient, assessmentResources, bundle };
