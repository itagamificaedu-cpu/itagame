import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import ScannerCliente from "./ScannerCliente";

export default async function PaginaScannerPresenca() {
  await exigirAssinaturaAtiva();
  return <ScannerCliente />;
}
