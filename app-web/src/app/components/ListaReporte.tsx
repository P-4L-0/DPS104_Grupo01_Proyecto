import { TarjetaReporte } from "./TarjetaReporte";

export interface Reporte {
  id: string;
  titulo: string;
  categoria: string;
  ubicacion: string;
  estado: string;
  fecha: string;
  imagenUrl: string;
}

interface ListaReportesProps {
  reportes: Reporte[];
  onSelectReporte?: (id: string) => void;
}

export function ListaReportes({ reportes, onSelectReporte }: ListaReportesProps) {
  if (!reportes || reportes.length === 0) {
    return <p>No hay reportes comunitarios registrados por el momento.</p>;
  }

  return (
    <>
      {reportes.map((item) => (
        <div
          key={item.id}
          onClick={() => onSelectReporte?.(item.id)}
          style={{ cursor: "pointer" }}
        >
          <TarjetaReporte
            titulo={item.titulo}
            categoria={item.categoria}
            ubicacion={item.ubicacion}
            estado={item.estado}
            fecha={item.fecha}
            imagenUrl={item.imagenUrl}
          />
        </div>
      ))}
    </>
  );
}