import { openPanel, closePanel, replaceContent } from "./panels.js?v=106";
import { APP_VERSION } from "./config.js?v=106";

const versions=[
  [APP_VERSION,"2027-01-01","history106","histMotion","histCatalog"],
  ["105","2027-01-01","history105","histOpen","histCard"],
  ["104","2027-01-01","history104","historyLoad","historyRetry"],
  ["103","2027-01-01","history103","historyRead","historyShow"],
  ["102","2027-01-01","historyNew","historyCapture","historyLive","historyMove"],
  ["101",null,"history101","previous101"],
  ["99",null,"history99","previous99"],
  ["37",null,"history37","previous37"]
];

export function setupHistory(t) {
  const $=id=>document.getElementById(id);
  const dialog=$("history");
  $("historyBtn").onclick=()=>{
    const cards=versions.map(([number,date,title,...lines])=>{
      const item=document.createElement("article");
      const version=document.createElement("span"),heading=document.createElement("h3");
      version.textContent="v"+number;
      heading.textContent=t(title);
      const body=document.createElement("div");
      body.appendChild(heading);
      if(date) {
        const day=document.createElement("time");
        day.dateTime=date;
        day.textContent=new Date(date+"T12:00:00Z").toLocaleDateString(document.documentElement.lang,
          {day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
        body.appendChild(day);
      }
      for(const key of lines){
        const p=document.createElement("p");p.textContent=t(key);body.appendChild(p);
      }
      item.append(version,body);return item;
    });
    replaceContent($("versions"),...cards);
    openPanel(dialog); dialog.scrollTop=0;
  };
  $("historyClose").onclick=()=>closePanel(dialog);
  return ()=>{
    $("historyTitle").textContent=$("historyLink").textContent=t("history");
    $("historyClose").textContent=t("back");
  };
}
