
import proxy from "express-http-proxy";

// Adds a unique request ID to the request headers.
// This helps track the same request across different microservices.
const attachTraceId = (proxyReqOpts, srcReq) => {

  // Check if the original request has a request ID.
  if (srcReq.id) {

    // Custom header: Extra information added to an HTTP request.
    // x-request-id helps identify and track the request across services.
    proxyReqOpts.headers["x-request-id"] = srcReq.id;
  }

  return proxyReqOpts;
};


// Creates a proxy that forwards request ID and user information.
// Use this when the target service needs user details.
export const proxyWithUser = (serviceUrl) => {
  return proxy(serviceUrl, {

    // Do not buffer/re-serialize request bodies so multipart/form-data and SSE stream cleanly.
    parseReqBody: false,

    // Runs before forwarding the request to the target service.
    // Allows us to modify request options and add custom headers.
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {

      // Use a fresh upstream connection per request to avoid keep-alive 400s on multipart streams.
      proxyReqOpts.agent = false;

      // Add the request ID to track the request.
      attachTraceId(proxyReqOpts, srcReq);

      // Check if user information is available.
      if (srcReq.user) {

        // Custom headers: Extra information sent with the HTTP request.
        // These headers allow the target microservice to identify the user.

        // Pass the logged-in user's ID.
        if (srcReq.user.userId) {
          proxyReqOpts.headers["x-user-id"] = String(srcReq.user.userId);
        }

        // Pass the logged-in user's email.
        if (srcReq.user.email) {
          proxyReqOpts.headers["x-user-email"] = String(srcReq.user.email);
        }

        // Pass the logged-in user's avatar URL if present (email/password users may not have one).
        if (srcReq.user.avatar) {
          proxyReqOpts.headers["x-user-avatar"] = String(srcReq.user.avatar);
        }
      }

      // Return updated request options with custom headers.
      return proxyReqOpts;
    }
  });
};


// Creates a proxy that forwards only the request ID.
// Use this when the target service does not need user information.
export const proxyWithTrace = (serviceUrl) => {
  return proxy(serviceUrl, {

    // Forward request data as a stream.
    stream: true,

    // Add the request ID before forwarding the request.
    proxyReqOptDecorator: (proxyReqOpts, srcReq) =>
      attachTraceId(proxyReqOpts, srcReq)
  });
};
