// Dated, nationally published statistics only. These are not Mamta Care totals,
// live registry observations, recovery rates or treatment outcomes.
export const cancerIncidence=Object.freeze({
 year:2024,
 annualNewCases:1562581,
 publisher:"IARC / WHO – GLOBOCAN 2024",
 edition:"September 2026",
 sourceUrl:"https://gco.iarc.who.int/media/globocan/factsheets/populations/356-india-fact-sheet.pdf"
});
export function averageDailyIncidence({year,annualNewCases}){
 if(!Number.isSafeInteger(year)||year<1900||year>9999||!Number.isSafeInteger(annualNewCases)||annualNewCases<0)throw new TypeError("Invalid published incidence data");
 const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;
 return Math.round(annualNewCases/days);
}
export const cancerCare=Object.freeze({
 functionalDayCareCentres:525,
 breastCancerScreeningsCrore:18.03,
 screeningAsOf:"30 November 2026",
 reportDate:"December 2026",
 publisher:"Ministry of Health and Family Welfare – December 2026 report",
 sourceUrl:"https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/dec/doc_10752_20261214_17334401.pdf#page=98"
});
export const registrySource=Object.freeze({
 publisher:"ICMR-NCDIR National Cancer Registry Programme",
 sourceUrl:"https://samiksha.ncdirindia.org/"
});
