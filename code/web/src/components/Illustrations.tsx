// Hình minh hoạ vẽ bằng SVG, tông xanh của EduManage, đặt trên nền xanh đậm
import { type ReactNode, useId } from "react";

const C = {
  blue: "#136ADA",
  blue2: "#2A7FE8",
  light: "#D9E9FC",
  pale: "#EEF5FE",
  navy: "#0B2F66",
  orange: "#F97316",
  amber: "#FBBF24",
  green: "#34D399",
  white: "#FFFFFF",
};

function Art({ children, className = "" }: { children: (shadow: string) => ReactNode; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 400 300" className={className} aria-hidden="true" focusable="false">
      <defs>
        <filter id={`s${id}`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor={C.navy} floodOpacity="0.28" />
        </filter>
      </defs>
      {/* vòng sáng phía sau */}
      <circle cx="200" cy="150" r="138" fill={C.white} opacity="0.07" />
      <circle cx="200" cy="150" r="100" fill={C.white} opacity="0.07" />
      {children(`url(#s${id})`)}
    </svg>
  );
}

/** Dòng chữ giả: thanh bo tròn */
const Line = ({ x, y, w, fill = C.light, h = 6 }: { x: number; y: number; w: number; fill?: string; h?: number }) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} />;

/** Bảng điều khiển: thẻ số liệu, biểu đồ cột và đường */
export function DashboardArt({ className }: { className?: string }) {
  const bars = [38, 58, 46, 72, 54, 84];
  return (
    <Art className={className}>
      {(shadow) => (
        <>
          <g filter={shadow}>
            <rect x="72" y="56" width="262" height="184" rx="16" fill={C.white} />
          </g>
          <path d="M72 72a16 16 0 0 1 16-16h230a16 16 0 0 1 16 16v14H72z" fill={C.pale} />
          <circle cx="90" cy="71" r="4" fill={C.orange} />
          <circle cx="104" cy="71" r="4" fill={C.amber} />
          <circle cx="118" cy="71" r="4" fill={C.green} />
          {/* menu trái */}
          <rect x="84" y="100" width="54" height="12" rx="6" fill={C.blue} />
          <Line x={84} y={122} w={46} />
          <Line x={84} y={138} w={52} />
          <Line x={84} y={154} w={40} />
          <Line x={84} y={170} w={48} />
          {/* thẻ số liệu */}
          {[150, 210, 270].map((x, i) => (
            <g key={x}>
              <rect x={x} y="98" width="52" height="38" rx="9" fill={i === 2 ? "#FFF4E6" : C.pale} />
              <Line x={x + 8} y={106} w={22} h={5} fill={i === 2 ? "#FED7AA" : C.light} />
              <Line x={x + 8} y={118} w={32} h={9} fill={i === 2 ? C.orange : C.blue} />
            </g>
          ))}
          {/* biểu đồ cột */}
          <line x1="150" y1="226" x2="252" y2="226" stroke={C.light} strokeWidth="2" />
          {bars.map((h, i) => (
            <rect key={i} x={154 + i * 16} y={224 - h * 0.85} width="10" height={h * 0.85} rx="3" fill={i === 5 ? C.orange : C.blue} />
          ))}
          {/* biểu đồ đường */}
          <rect x="262" y="148" width="60" height="78" rx="9" fill={C.pale} />
          <polyline points="268,212 280,196 292,202 304,176 316,166" fill="none" stroke={C.blue} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="316" cy="166" r="4" fill={C.white} stroke={C.blue} strokeWidth="3" />
          {/* thẻ học sinh nổi */}
          <g filter={shadow}>
            <rect x="22" y="176" width="118" height="52" rx="14" fill={C.white} />
          </g>
          <circle cx="47" cy="202" r="15" fill={C.light} />
          <circle cx="47" cy="197" r="6" fill={C.blue} />
          <path d="M36 212a11 9 0 0 1 22 0z" fill={C.blue} />
          <Line x={70} y={192} w={56} h={7} fill={C.navy} />
          <Line x={70} y={206} w={38} />
          {/* huy hiệu hoàn thành */}
          <g filter={shadow}>
            <circle cx="336" cy="62" r="24" fill={C.green} />
          </g>
          <path d="M325 62l8 8 15-16" fill="none" stroke={C.white} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </Art>
  );
}

/** Lịch học: tờ lịch có tiết được tô màu và đồng hồ */
export function ScheduleArt({ className }: { className?: string }) {
  const filled: Record<string, string> = { "0-1": C.blue, "1-3": C.orange, "2-0": C.blue2, "2-2": C.blue, "3-4": C.amber, "1-0": C.light, "3-1": C.light };
  return (
    <Art className={className}>
      {(shadow) => (
        <>
          <g filter={shadow}>
            <rect x="82" y="58" width="236" height="188" rx="16" fill={C.white} />
          </g>
          <path d="M82 74a16 16 0 0 1 16-16h204a16 16 0 0 1 16 16v26H82z" fill={C.blue} />
          {[128, 200, 272].map((x) => (
            <g key={x}>
              <rect x={x - 5} y="46" width="10" height="24" rx="5" fill={C.navy} />
            </g>
          ))}
          <Line x={100} y={78} w={70} h={8} fill={C.white} />
          {/* lưới ngày */}
          {Array.from({ length: 4 }, (_, r) =>
            Array.from({ length: 5 }, (_, c) => {
              const fill = filled[`${r}-${c}`];
              return <rect key={`${r}-${c}`} x={98 + c * 42} y={114 + r * 31} width="34" height="23" rx="6" fill={fill ?? C.pale} />;
            }),
          )}
          {/* đồng hồ */}
          <g filter={shadow}>
            <circle cx="318" cy="222" r="38" fill={C.white} />
          </g>
          <circle cx="318" cy="222" r="30" fill="none" stroke={C.light} strokeWidth="4" />
          {[0, 90, 180, 270].map((a) => (
            <rect key={a} x="316.5" y="196" width="3" height="7" rx="1.5" fill={C.blue} transform={`rotate(${a} 318 222)`} />
          ))}
          <path d="M318 222V204M318 222l12 8" stroke={C.navy} strokeWidth="4" strokeLinecap="round" />
          <circle cx="318" cy="222" r="4" fill={C.orange} />
          {/* nhãn tiết học nổi */}
          <g filter={shadow}>
            <rect x="34" y="150" width="96" height="40" rx="12" fill={C.white} />
          </g>
          <rect x="44" y="160" width="6" height="20" rx="3" fill={C.orange} />
          <Line x={58} y={162} w={56} h={6} fill={C.navy} />
          <Line x={58} y={174} w={36} h={5} />
        </>
      )}
    </Art>
  );
}

/** Nhắn tin: bong bóng chat kèm dấu đã xem */
export function ChatArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      {(shadow) => (
        <>
          {/* khung điện thoại */}
          <g filter={shadow}>
            <rect x="132" y="36" width="136" height="236" rx="24" fill={C.white} />
          </g>
          <rect x="142" y="48" width="116" height="212" rx="16" fill={C.pale} />
          <rect x="182" y="40" width="36" height="6" rx="3" fill={C.light} />
          {/* tin đến */}
          <circle cx="156" cy="88" r="9" fill={C.orange} />
          <rect x="170" y="72" width="76" height="30" rx="12" fill={C.white} />
          <Line x={180} y={83} w={52} h={6} />
          {/* tin đi */}
          <rect x="166" y="114" width="82" height="42" rx="12" fill={C.blue} />
          <Line x={176} y={125} w={60} h={6} fill={C.light} />
          <Line x={176} y={138} w={40} h={6} fill={C.light} />
          <path d="M218 166l4 4 7-8M226 166l4 4 7-8" fill="none" stroke={C.blue} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* đang soạn */}
          <circle cx="156" cy="196" r="9" fill={C.orange} />
          <rect x="170" y="184" width="48" height="26" rx="12" fill={C.white} />
          {[182, 194, 206].map((x, i) => (
            <circle key={x} cx={x} cy="197" r="3.5" fill={C.blue} opacity={0.4 + i * 0.25} />
          ))}
          <rect x="150" y="228" width="100" height="22" rx="11" fill={C.white} />
          <circle cx="238" cy="239" r="7" fill={C.blue} />
          {/* bong bóng nổi hai bên */}
          <g filter={shadow}>
            <path d="M40 96h76a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14H64l-14 12v-12H40a14 14 0 0 1-14-14v-26a14 14 0 0 1 14-14z" fill={C.white} />
          </g>
          <Line x={42} y={112} w={70} h={7} fill={C.navy} />
          <Line x={42} y={127} w={48} h={6} />
          <g filter={shadow}>
            <path d="M296 168h68a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14h-10v12l-14-12h-44a14 14 0 0 1-14-14v-26a14 14 0 0 1 14-14z" fill={C.amber} />
          </g>
          <Line x={296} y={184} w={64} h={7} fill={C.white} />
          <Line x={296} y={199} w={42} h={6} fill="#FEF3C7" />
        </>
      )}
    </Art>
  );
}

/** Mã QR giả lập: 3 ô định vị + các ô ngẫu nhiên cố định */
function Qr({ x, y, size }: { x: number; y: number; size: number }) {
  const n = 21;
  const cell = size / n;
  const finder = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  const cells: ReactNode[] = [];
  let seed = 7;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      seed = (seed * 9301 + 49297) % 233280;
      if (!finder(r, c) && seed / 233280 > 0.52) cells.push(<rect key={`${r}-${c}`} x={x + c * cell} y={y + r * cell} width={cell} height={cell} fill={C.navy} />);
    }
  }
  const eye = (ex: number, ey: number) => (
    <g key={`${ex}-${ey}`}>
      <rect x={ex} y={ey} width={cell * 7} height={cell * 7} rx={cell} fill={C.navy} />
      <rect x={ex + cell} y={ey + cell} width={cell * 5} height={cell * 5} rx={cell * 0.6} fill={C.white} />
      <rect x={ex + cell * 2} y={ey + cell * 2} width={cell * 3} height={cell * 3} rx={cell * 0.5} fill={C.blue} />
    </g>
  );
  return (
    <g>
      {cells}
      {eye(x, y)}
      {eye(x + cell * (n - 7), y)}
      {eye(x, y + cell * (n - 7))}
    </g>
  );
}

/** Học phí: thẻ thanh toán QR, đồng xu và dấu thành công */
export function PaymentArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      {(shadow) => (
        <>
          <g filter={shadow}>
            <rect x="120" y="40" width="160" height="214" rx="18" fill={C.white} />
          </g>
          <Line x={140} y={58} w={80} h={8} fill={C.navy} />
          <Line x={140} y={72} w={54} h={6} />
          <rect x="140" y="88" width="120" height="120" rx="10" fill={C.pale} />
          <Qr x={148} y={96} size={104} />
          <rect x="140" y="220" width="120" height="20" rx="10" fill={C.blue} />
          <Line x={170} y={227} w={60} h={6} fill={C.light} />
          {/* đồng xu */}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <ellipse cx="78" cy={230 - i * 14} rx="34" ry="11" fill="#D97706" />
              <ellipse cx="78" cy={226 - i * 14} rx="34" ry="11" fill={C.amber} />
            </g>
          ))}
          <ellipse cx="78" cy="198" rx="18" ry="5" fill="#FDE68A" />
          {/* thông báo đã thanh toán */}
          <g filter={shadow}>
            <rect x="262" y="96" width="118" height="54" rx="14" fill={C.white} />
          </g>
          <circle cx="288" cy="123" r="14" fill={C.green} />
          <path d="M281 123l5 5 9-10" fill="none" stroke={C.white} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <Line x={310} y={114} w={56} h={7} fill={C.navy} />
          <Line x={310} y={128} w={38} h={6} />
        </>
      )}
    </Art>
  );
}

/** Trợ lý AI: robot với bong bóng trả lời */
export function AssistantArt({ className }: { className?: string }) {
  const spark = (x: number, y: number, s: number, fill: string) => (
    <path key={`${x}-${y}`} d={`M${x} ${y - s}q${s * 0.2} ${s * 0.8} ${s} ${s}q-${s * 0.8} ${s * 0.2}-${s} ${s}q-${s * 0.2}-${s * 0.8}-${s}-${s}q${s * 0.8}-${s * 0.2} ${s}-${s}z`} fill={fill} />
  );
  return (
    <Art className={className}>
      {(shadow) => (
        <>
          {/* robot */}
          <line x1="150" y1="78" x2="150" y2="56" stroke={C.white} strokeWidth="5" strokeLinecap="round" />
          <circle cx="150" cy="50" r="9" fill={C.amber} />
          <g filter={shadow}>
            <rect x="80" y="78" width="140" height="112" rx="32" fill={C.white} />
          </g>
          <rect x="96" y="96" width="108" height="66" rx="22" fill={C.navy} />
          <circle cx="126" cy="128" r="10" fill={C.green} />
          <circle cx="174" cy="128" r="10" fill={C.green} />
          <path d="M136 148q14 10 28 0" fill="none" stroke={C.light} strokeWidth="4" strokeLinecap="round" />
          <rect x="68" y="116" width="12" height="32" rx="6" fill={C.light} />
          <rect x="220" y="116" width="12" height="32" rx="6" fill={C.light} />
          <g filter={shadow}>
            <rect x="104" y="196" width="92" height="56" rx="20" fill={C.white} />
          </g>
          <circle cx="150" cy="224" r="12" fill={C.blue} />
          {/* bong bóng trả lời */}
          <g filter={shadow}>
            <path d="M250 64h110a16 16 0 0 1 16 16v62a16 16 0 0 1-16 16h-84l-18 16v-16h-8a16 16 0 0 1-16-16V80a16 16 0 0 1 16-16z" fill={C.white} />
          </g>
          <Line x={252} y={84} w={96} h={7} fill={C.navy} />
          <Line x={252} y={100} w={108} />
          <Line x={252} y={114} w={86} />
          <Line x={252} y={128} w={60} fill={C.blue} />
          {/* câu hỏi */}
          <g filter={shadow}>
            <rect x="244" y="190" width="118" height="40" rx="14" fill={C.blue2} />
          </g>
          <Line x={258} y={202} w={80} h={6} fill={C.light} />
          <Line x={258} y={214} w={52} h={6} fill={C.light} />
          {spark(52, 70, 12, C.amber)}
          {spark(232, 40, 8, C.white)}
          {spark(372, 186, 9, C.amber)}
        </>
      )}
    </Art>
  );
}

/** Học tập: bảng điểm và huy chương */
export function GradesArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      {(shadow) => (
        <>
          <g filter={shadow}>
            <rect x="96" y="44" width="180" height="220" rx="16" fill={C.white} />
          </g>
          <rect x="96" y="44" width="180" height="46" rx="16" fill={C.blue} />
          <rect x="96" y="74" width="180" height="16" fill={C.blue} />
          <Line x={114} y={60} w={80} h={8} fill={C.white} />
          <Line x={114} y={74} w={50} h={5} fill={C.light} />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <Line x={114} y={108 + i * 28} w={70} h={7} fill={i % 2 ? C.light : "#C7DCF8"} />
              <rect x={222} y={102 + i * 28} width="38" height="18" rx="9" fill={i === 1 ? "#FFF4E6" : C.pale} />
              <Line x={230} y={108 + i * 28} w={22} h={6} fill={i === 1 ? C.orange : C.blue} />
            </g>
          ))}
          {/* huy chương */}
          <path d="M300 150l-14 52 18-8 10 16 12-50z" fill={C.orange} />
          <path d="M338 150l14 52-18-8-10 16-12-50z" fill="#EA580C" />
          <g filter={shadow}>
            <circle cx="319" cy="140" r="34" fill={C.amber} />
          </g>
          <circle cx="319" cy="140" r="24" fill="#FDE68A" />
          <path d="M319 124l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#D97706" />
          {/* bút */}
          <g transform="rotate(-35 70 200)">
            <rect x="40" y="194" width="74" height="14" rx="4" fill={C.white} />
            <rect x="40" y="194" width="16" height="14" rx="3" fill={C.orange} />
            <path d="M114 194l14 7-14 7z" fill="#FED7AA" />
          </g>
        </>
      )}
    </Art>
  );
}
