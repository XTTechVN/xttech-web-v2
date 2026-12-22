/** Đọc thống kê WebRTC của cuộc gọi: đường nối, RTT, mất gói, tốc độ nhận → mức tín hiệu 0..3 */

export type CallRoute = 'relay' | 'srflx' | 'prflx' | 'host' | 'unknown';

export interface CallQuality {
  /** 0 = chưa có dữ liệu hoặc đang mất tín hiệu, 1 = yếu, 2 = trung bình, 3 = tốt */
  level: 0 | 1 | 2 | 3;
  rttMs: number | null;
  /** % gói nhận bị mất trong lần đo gần nhất */
  lossPct: number;
  kbpsIn: number;
  /** Tốc độ gửi đi (kbps): 0 trong khi đang gọi nghĩa là micro của mình không ra tiếng (iPhone gọi đi từng bị) */
  kbpsOut: number;
  route: CallRoute;
  /** Giao thức nối tới TURN (udp/tcp/tls) khi `route = relay` */
  relayProtocol?: string;
}

/** Số liệu cộng dồn, dùng để tính chênh lệch giữa hai lần đo */
export interface StatsCursor {
  at: number;
  bytes: number;
  received: number;
  lost: number;
  sent: number;
}

export const EMPTY_CURSOR: StatsCursor = { at: 0, bytes: 0, received: 0, lost: 0, sent: 0 };

export const NO_SIGNAL: CallQuality = { level: 0, rttMs: null, lossPct: 0, kbpsIn: 0, kbpsOut: 0, route: 'unknown' };

const LEVEL_TEXT = ['Mất tín hiệu', 'Tín hiệu yếu', 'Tín hiệu trung bình', 'Tín hiệu tốt'] as const;
export const qualityText = (level: CallQuality['level']): string => LEVEL_TEXT[level];

type Report = Record<string, unknown>;
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

function levelOf(rttMs: number | null, lossPct: number, kbpsIn: number, hadTraffic: boolean): CallQuality['level'] {
  if (hadTraffic && kbpsIn < 1) return 0; // đang gọi mà không nhận được gì trong lần đo này
  if ((rttMs ?? 0) > 400 || lossPct > 10) return 1;
  if ((rttMs ?? 0) > 200 || lossPct > 3) return 2;
  return 3;
}

/** Một lần đo; trả chất lượng và mốc mới. `prev.at = 0` là lần đầu (chưa tính được tốc độ, mặc định tốt nếu nối được) */
export async function sampleCall(pc: RTCPeerConnection, prev: StatsCursor): Promise<{ quality: CallQuality; cursor: StatsCursor }> {
  const reports: Report[] = [];
  (await pc.getStats()).forEach((r) => reports.push(r as Report));
  const byId = new Map(reports.map((r) => [r.id as string, r]));
  const transport = reports.find((r) => r.type === 'transport' && r.selectedCandidatePairId);
  const pair = (transport && byId.get(transport.selectedCandidatePairId as string)) ?? reports.find((r) => r.type === 'candidate-pair' && (r.selected || (r.nominated && r.state === 'succeeded')));
  const local = pair ? byId.get(pair.localCandidateId as string) : undefined;

  let bytes = 0;
  let received = 0;
  let lost = 0;
  let sent = 0;
  for (const r of reports) {
    if (r.type === 'outbound-rtp') sent += num(r.bytesSent);
    if (r.type !== 'inbound-rtp') continue;
    bytes += num(r.bytesReceived);
    received += num(r.packetsReceived);
    lost += num(r.packetsLost);
  }
  const now = performance.now();
  const cursor: StatsCursor = { at: now, bytes, received, lost, sent };
  const seconds = prev.at ? (now - prev.at) / 1000 : 0;
  const kbpsIn = seconds > 0 ? Math.max(0, ((bytes - prev.bytes) * 8) / 1000 / seconds) : 0;
  const kbpsOut = seconds > 0 ? Math.max(0, ((sent - prev.sent) * 8) / 1000 / seconds) : 0;
  const dRecv = Math.max(0, received - prev.received);
  const dLost = Math.max(0, lost - prev.lost);
  const lossPct = dRecv + dLost > 0 ? (dLost / (dRecv + dLost)) * 100 : 0;
  const rtt = pair && typeof pair.currentRoundTripTime === 'number' ? Math.round(pair.currentRoundTripTime * 1000) : null;
  const candidateType = local?.candidateType as string | undefined;
  const route: CallRoute = candidateType === 'relay' || candidateType === 'srflx' || candidateType === 'prflx' || candidateType === 'host' ? candidateType : 'unknown';

  return {
    cursor,
    quality: {
      level: pair ? levelOf(rtt, lossPct, kbpsIn, seconds > 0) : 0,
      rttMs: rtt,
      lossPct: Math.round(lossPct * 10) / 10,
      kbpsIn: Math.round(kbpsIn),
      kbpsOut: Math.round(kbpsOut),
      route,
      relayProtocol: route === 'relay' ? (local?.relayProtocol as string | undefined) : undefined,
    },
  };
}
