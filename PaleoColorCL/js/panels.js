// Los navegadores integrados de algunos teléfonos no tienen diálogo modal.
export function openPanel(dialog) {
  if(dialog.open || dialog.hasAttribute("open")) return;
  try { dialog.showModal(); }
  catch {
    dialog.classList.add("inlineViewer");
    dialog.setAttribute("open","");
    if(!dialog.open)dialog.open=true;
  }
}
export function closePanel(dialog) {
  if(typeof dialog.close==="function" && !dialog.classList.contains?.("inlineViewer")) dialog.close();
  else {
    dialog.removeAttribute("open");
    dialog.open=false;
    dialog.dispatchEvent(new Event("close"));
  }
}
export function replaceContent(node,...children) {
  if(typeof node.replaceChildren==="function") node.replaceChildren(...children);
  else {
    node.textContent="";
    for(const child of children)node.appendChild(child);
  }
}
