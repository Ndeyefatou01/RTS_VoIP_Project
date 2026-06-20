// Calcul de la bande passante par appel et totale

class BandwidthEngine {

  static CODECS = {
    G711:  { bitrate: 64,  pps: 50, payload: 160, bw: 87.2, label: 'PCM 64 kbps'     },
    G729:  { bitrate: 8,   pps: 50, payload: 20,  bw: 31.2, label: 'CS-ACELP 8 kbps' },
    G7231: { bitrate: 6.3, pps: 33, payload: 24,  bw: 21.9, label: 'MP-MLQ 6.3 kbps' },
  };

  // Overhead IP(20B) + UDP(8B) + RTP(12B) = 40 octets
  static OVERHEAD = 40;

  // Bande passante par appel en kbps
  static bwPerCall(codec) {
    const c = BandwidthEngine.CODECS[codec];
    return ((c.payload + BandwidthEngine.OVERHEAD) * c.pps * 8) / 1000;
  }

  // Bande passante totale pour N circuits
  static totalBw(codec, N, vad) {
    let total = N * BandwidthEngine.bwPerCall(codec);
    if (vad === 'oui') total *= 0.5; // VAD réduit le silence (~50%)
    if (total >= 1000) return (total / 1000).toFixed(2) + ' Mbps';
    return total.toFixed(1) + ' kbps';
  }
}
