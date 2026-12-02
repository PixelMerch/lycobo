import { spawn } from "node:child_process";
import { access } from "node:fs/promises";
import { request } from "node:http";
import { resolve } from "node:path";
import { pipeline } from "node:stream";
import { fileURLToPath } from "node:url";

const replayHost = "meshy.localhost";
const defaultRecording = fileURLToPath(
  new URL("../../../page-take/recordings/meshy/source/", import.meta.url),
);
const localHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;
const imageOrigin = "https://cdn.meshy.ai";
const galleryCover =
  /^\/_w\/(?:2_______________|3_________)(\/uploads\/prod\/[a-f0-9]{64}\/publish\/cover-(?:portrait|square)\/[a-f0-9-]{36}\.(?:png|jpg))$/;
const landingImage =
  /^\/(?:_w\/(?:2_______________|3_________)|__archive\/origin-1)(\/(?:ti_[\w,:]+\/)?landing-assets\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.(?:svg|png|webp|gif|jpe?g|avif))$/;
const previewHeaders = {
  "Cache-Control": "no-store",
  "Content-Type": "text/plain; charset=utf-8",
  "X-Robots-Tag": "noindex, nofollow",
};

function waitForReplayPort(child) {
  return new Promise((ready, fail) => {
    const timer = setTimeout(() => {
      child.kill();
      fail(new Error("The recording server did not start."));
    }, 5000);
    let output = "";
    child.stdout.on("data", (chunk) => {
      output += chunk;
      const address = /http:\/\/127\.0\.0\.1:(\d+)\//.exec(output);
      if (!address) return;
      clearTimeout(timer);
      ready(Number(address[1]));
    });
    child.once("error", (error) => {
      clearTimeout(timer);
      fail(error);
    });
    child.once("exit", () => {
      clearTimeout(timer);
      fail(new Error("The recording server exited."));
    });
  });
}

function proxyRecording(req, res, port) {
  const upstream = request(
    {
      hostname: "127.0.0.1",
      port,
      path: req.url,
      method: req.method,
      // 只转发媒体分段请求，避免把浏览器凭证传给录制服务。
      headers: req.headers.range ? { Range: req.headers.range } : undefined,
    },
    (response) => {
      // 只为录制中缺失的公开首页图片保留原始资源地址。
      const missingImage =
        response.statusCode === 404 &&
        (galleryCover.exec(req.url)?.[1] ?? landingImage.exec(req.url)?.[1]);
      if (missingImage) {
        response.resume();
        res
          .writeHead(302, {
            ...previewHeaders,
            Location: imageOrigin + missingImage,
            "Referrer-Policy": "no-referrer",
          })
          .end();
        return;
      }
      const policy = response.headers["content-security-policy"];
      res.writeHead(response.statusCode ?? 502, {
        ...response.headers,
        ...(policy && {
          "Content-Security-Policy": `${policy}; img-src 'self' data: blob: ${imageOrigin}`,
        }),
        "Cross-Origin-Resource-Policy": "same-origin",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": previewHeaders["X-Robots-Tag"],
      });
      pipeline(response, res, (error) => {
        if (error) upstream.destroy();
      });
    },
  );
  res.once("close", () => upstream.destroy());
  upstream.once("error", () => {
    if (!res.headersSent) res.writeHead(502, previewHeaders);
    res.end("The recording server is unavailable.");
  });
  upstream.end();
}

/** 在 Astro 开发服务器接入录制回放，通过独立主机名隔离原站脚本。 */
export function meshyReplay() {
  return {
    name: "meshy-recording",
    apply: "serve",
    configureServer(server) {
      const source = process.env.MESHY_RECORDING_DIR || defaultRecording;
      let child;
      let port;

      async function startReplay() {
        const entry = resolve(source, "serve.mjs");
        await access(entry);
        child = spawn(process.execPath, [entry, source, "0"], {
          stdio: ["ignore", "pipe", "inherit"],
        });
        child.once("close", () => {
          child = undefined;
          port = undefined;
        });
        return waitForReplayPort(child);
      }

      server.httpServer?.once("close", () => child?.kill());
      server.middlewares.use((req, res, next) => {
        const host = req.headers.host ?? "";
        const target = req.url ?? "/";
        const canRead = req.method === "GET" || req.method === "HEAD";
        if (canRead && localHost.test(host) && /^\/meshy\/?(?:\?|$)/.test(target)) {
          const portSuffix = /:\d+$/.exec(host)?.[0] ?? "";
          const query = new URL(target, "http://localhost").search;
          res
            .writeHead(302, {
              ...previewHeaders,
              Location: `http://${replayHost}${portSuffix}/${query}`,
            })
            .end();
          return;
        }
        if (host.split(":")[0] !== replayHost) {
          next();
          return;
        }
        if (!canRead || !/^\/(?!\/)/.test(target)) {
          res.writeHead(405, previewHeaders).end();
          return;
        }
        port ??= startReplay();
        void port
          .then((activePort) => proxyRecording(req, res, activePort))
          .catch(() => {
            port = undefined;
            res
              .writeHead(503, previewHeaders)
              .end(
                "Meshy recording unavailable. Set MESHY_RECORDING_DIR to the PageTake source directory.",
              );
          });
      });
    },
  };
}
