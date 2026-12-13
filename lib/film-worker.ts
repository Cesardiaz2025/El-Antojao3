const WORKER_SOURCE = `
importScripts('https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js');

function makeSlot() {
  const c = new OffscreenCanvas(1600, 900);
  const g = c.getContext('2d', { alpha: false });
  return { c, g };
}

self.onmessage = async (ev) => {
  const { key, url } = ev.data;
  try {
    if (typeof VideoDecoder === 'undefined') {
      throw new Error('VideoDecoder not supported');
    }

    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) {
      throw new Error('HTTP ' + res.status);
    }
    const buf = await res.arrayBuffer();
    buf.fileStart = 0;

    const mp4 = MP4Box.createFile();
    const pool = [makeSlot(), makeSlot(), makeSlot(), makeSlot()];
    const fallbackSlot = makeSlot();
    let chain = Promise.resolve();
    const pending = [];

    let decoder = null;
    let expectedSamples = 0;
    let fedSamples = 0;
    let finished = false;
    let maxFrameIndex = 0;

    const finishDecode = async () => {
      if (finished) return;
      finished = true;
      try {
        if (decoder && decoder.state !== 'closed') {
          await decoder.flush();
          decoder.close();
        }
        await Promise.all(pending);
        await chain;
        self.postMessage({ type: 'done', key, maxIndex: maxFrameIndex });
      } catch (err) {
        self.postMessage({ type: 'error', key, message: String(err) });
      }
    };

    mp4.onError = (e) => {
      self.postMessage({ type: 'error', key, message: String(e) });
    };

    mp4.onReady = (info) => {
      try {
        const track = info.videoTracks && info.videoTracks[0];
        if (!track) {
          throw new Error('No video track found');
        }
        expectedSamples = track.nb_samples || 0;

        const trak = mp4.getTrackById(track.id);
        let avcCBox = null;
        const entries = trak && trak.mdia && trak.mdia.minf && trak.mdia.minf.stbl && trak.mdia.minf.stbl.stsd && trak.mdia.minf.stbl.stsd.entries;
        if (entries) {
          for (let i = 0; i < entries.length; i++) {
            if (entries[i].avcC) {
              avcCBox = entries[i].avcC;
              break;
            }
          }
        }
        if (!avcCBox) {
          throw new Error('Missing avcC box');
        }

        const DS = typeof DataStream !== 'undefined' ? DataStream : MP4Box.DataStream;
        const stream = new DS(undefined, 0, DS.BIG_ENDIAN);
        avcCBox.write(stream);
        const descLen = Math.max(0, stream.position - 8);
        const description = new Uint8Array(stream.buffer, 8, descLen);

        decoder = new VideoDecoder({
          output: (frame) => {
            const i = Math.max(0, Math.round((frame.timestamp / 1e6) * 25));
            if (i > maxFrameIndex) maxFrameIndex = i;
            if (pool.length > 0) {
              const slot = pool.pop();
              try {
                slot.g.drawImage(frame, 0, 0, 1600, 900);
              } finally {
                frame.close();
              }
              const p = slot.c.convertToBlob({ type: 'image/jpeg', quality: 0.9 }).then((blob) => {
                pool.push(slot);
                self.postMessage({ type: 'frame', key, i, blob });
              });
              pending.push(p);
            } else {
              chain = chain.then(async () => {
                try {
                  fallbackSlot.g.drawImage(frame, 0, 0, 1600, 900);
                } finally {
                  frame.close();
                }
                const blob = await fallbackSlot.c.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
                self.postMessage({ type: 'frame', key, i, blob });
              });
            }
          },
          error: (err) => {
            self.postMessage({ type: 'error', key, message: String(err) });
          },
        });

        decoder.configure({
          codec: track.codec,
          codedWidth: track.video ? track.video.width : 1920,
          codedHeight: track.video ? track.video.height : 1080,
          description,
        });

        mp4.setExtractionOptions(track.id, null, { nbSamples: expectedSamples || 1000 });
        mp4.start();
      } catch (err) {
        self.postMessage({ type: 'error', key, message: String(err) });
      }
    };

    mp4.onSamples = (_id, _user, samples) => {
      if (!decoder || decoder.state === 'closed') return;
      for (let idx = 0; idx < samples.length; idx++) {
        const s = samples[idx];
        const chunk = new EncodedVideoChunk({
          type: s.is_sync ? 'key' : 'delta',
          timestamp: Math.round((s.cts * 1e6) / s.timescale),
          duration: Math.round((s.duration * 1e6) / s.timescale),
          data: s.data,
        });
        decoder.decode(chunk);
        fedSamples++;
      }
      if (expectedSamples > 0 && fedSamples >= expectedSamples) {
        finishDecode();
      }
    };

    mp4.appendBuffer(buf);
    mp4.flush();
    if (fedSamples > 0 && !finished) {
      finishDecode();
    }
  } catch (err) {
    self.postMessage({ type: 'error', key, message: String(err) });
  }
};
`;

export function createFilmWorker(): Worker {
  const blob = new Blob([WORKER_SOURCE], { type: 'application/javascript' });
  const blobUrl = URL.createObjectURL(blob);
  const worker = new Worker(blobUrl);
  URL.revokeObjectURL(blobUrl);
  return worker;
}
