document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector(".formulario-contato");
  if (!form) return;
  const status = document.createElement("p"); status.setAttribute("role","status"); form.append(status);
  const draft = sessionStorage.getItem("nextpage-contato-rascunho");
  if (draft) { try { for (const [key,value] of Object.entries(JSON.parse(draft))) { const input=form.querySelector(`#${key}`); if(input) input.value=value; } } catch {} }
  form.addEventListener("submit", async event => {
    event.preventDefault(); if (!form.reportValidity()) return;
    const values = Object.fromEntries(["nome","email","telefone","assunto","mensagem"].map(key=>[key,form.querySelector(`#${key}`).value.trim()]));
    const token=obterTokenCliente();
    if (!token) { sessionStorage.setItem("nextpage-contato-rascunho",JSON.stringify(values)); location.href="login.html?redirect=contato.html"; return; }
    const button=form.querySelector('button[type="submit"]'); button.disabled=true; status.textContent="Enviando solicitação...";
    try {
      const response=await fetch("/api/Chamado",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({titulo:`Contato: ${values.assunto}`,categoria:values.assunto,mensagem:`${values.nome} (${values.email})\nTelefone: ${values.telefone||"Não informado"}\n\n${values.mensagem}`})});
      const data=await response.json(); if(!response.ok) throw new Error(data.mensagem||"Não foi possível enviar sua solicitação.");
      sessionStorage.removeItem("nextpage-contato-rascunho");form.reset();status.textContent="Solicitação registrada. Acompanhe a resposta na Central de Suporte. ";
      const link=document.createElement("a");link.href="suporte.html";link.textContent="Ver meus chamados";status.append(link);
    } catch(error){status.textContent=error.message;} finally{button.disabled=false;}
  });
});
