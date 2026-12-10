// Datas da presença sempre no horário de Fortaleza, gravadas como dia puro (sem hora).

export function hojeFortaleza() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(new Date());
}

export function paraData(dia: string) {
  return new Date(`${dia}T00:00:00.000Z`);
}

export function diaDe(data: Date) {
  return data.toISOString().slice(0, 10);
}

export function dataPorExtenso(dia: string) {
  const texto = paraData(dia).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
