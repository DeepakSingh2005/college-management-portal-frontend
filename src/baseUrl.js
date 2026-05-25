const trimTrailingSlash = (value = "") => value.replace(/\/+$/, "");

export const baseApiURL = () => {
  const configuredApiUrl = trimTrailingSlash(process.env.REACT_APP_APILINK || "");

  if (configuredApiUrl) {
    return configuredApiUrl;
  }

  if (typeof window !== "undefined") {
    const { hostname, origin } = window.location;

    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return "http://localhost:4000/api";
    }

    return `${trimTrailingSlash(origin)}/api`;
  }

  return "http://localhost:4000/api";
};
