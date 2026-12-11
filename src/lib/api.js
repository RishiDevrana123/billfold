async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      },
    });
  } catch {
    throw new Error("The server is unreachable. Check your connection and try again.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error ?? "Something went wrong. Try again.");
    Object.assign(error, {
      code: data.code,
      status: response.status,
      fallback: data.fallback,
      emailSent: data.emailSent,
    });
    throw error;
  }
  return data;
}

export function parseWithAi(description) {
  return request("/api/intake", {
    method: "POST",
    body: JSON.stringify({ description }),
  });
}

export function saveLead(payload) {
  return request("/api/leads", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
