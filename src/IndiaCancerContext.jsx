import React from "react";
import {cancerIncidence,cancerCare,registrySource,averageDailyIncidence} from "./data/india-cancer-context.mjs";

const fmt=new Intl.NumberFormat("en-IN");
export default function IndiaCancerContext(){
 return <section id="india-cancer-context" className="mc-india-cancer" aria-labelledby="mc-india-cancer-title">
  <div className="mc-india-cancer-head">
   <h2 id="mc-india-cancer-title">Why hair donation matters.</h2>
   <p>India’s cancer registries collect and validate cases continuously. As access to care expands, compassion and practical support matter too.</p>
  </div>
  <div className="mc-india-cancer-grid">
   <div className="mc-india-burden">
    <h3>India’s cancer burden</h3>
    <strong className="mc-india-cancer-big">{fmt.format(averageDailyIncidence(cancerIncidence))}</strong>
    <span className="mc-india-cancer-label">Estimated new cancer cases per day</span>
    <p>Based on {fmt.format(cancerIncidence.annualNewCases)} estimated new cases in {cancerIncidence.year}. This is an annual daily average, not a live registration count.</p>
   </div>
   <div className="mc-india-care">
    <h3>Progress in cancer care</h3>
    <div className="mc-india-care-stats">
     <div><strong>{fmt.format(cancerCare.functionalDayCareCentres)}</strong><span>Functional district day-care cancer centres</span><small>Reported in {cancerCare.reportDate}</small></div>
     <div><strong>{fmt.format(cancerCare.breastCancerScreeningsCrore)} crore</strong><span>Reported breast cancer screenings</span><small>By {cancerCare.screeningAsOf}</small></div>
    </div>
    <p>These services bring cancer screening and follow-up care closer to communities. They measure access to care, not cures or recovery rates.</p>
   </div>
  </div>
  <div className="mc-india-cancer-foot">
   <p><strong>Mamta Care’s role:</strong> Your donated hair helps provide wig support for people experiencing hair loss during cancer treatment.</p>
   <div className="mc-india-cancer-sources" aria-label="Published data sources"><span>Published sources:</span> <a href={cancerIncidence.sourceUrl} target="_blank" rel="noopener noreferrer">IARC / WHO (GLOBOCAN {cancerIncidence.year})</a><span aria-hidden="true"> · </span><a href={cancerCare.sourceUrl} target="_blank" rel="noopener noreferrer">Ministry of Health, Dec 2026</a><span aria-hidden="true"> · </span><a href={registrySource.sourceUrl} target="_blank" rel="noopener noreferrer">ICMR-NCDIR</a></div>
  </div>
 </section>
}
