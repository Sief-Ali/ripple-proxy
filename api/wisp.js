import { createServer } from "node:http";
import { server as wispServer } from "@mercuryworkshop/wisp-js";

// Vercel routes /wisp/* to this function. The Wisp protocol runs on the
// upgraded socket; ordinary HTTP requests to this endpoint are not valid.
const server = createServer((_req, res) => {
	res.writeHead(426, {
		"Cache-Control": "no-store",
		"Content-Type": "text/plain; charset=utf-8",
		"Upgrade": "websocket",
	});
	res.end("This endpoint requires a WebSocket connection.");
});

server.on("upgrade", (req, socket, head) => {
	// Keep the endpoint same-origin so other sites cannot silently embed it.
	const requestHost = req.headers.host;
	const origin = req.headers.origin;

	try {
		if (!requestHost || !origin || new URL(origin).host !== requestHost) {
			socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
			socket.destroy();
			return;
		}
	} catch {
		socket.destroy();
		return;
	}

	// Vercel rewrites /wisp/* to /api/wisp, changing req.url. wisp-js decides
	// between the multiplexed Wisp protocol and legacy WSProxy mode using
	// request.url.endsWith("/"). Restore the public endpoint path before routing.
	req.url = "/wisp/";
	wispServer.routeRequest(req, socket, head);
});

export default server;
