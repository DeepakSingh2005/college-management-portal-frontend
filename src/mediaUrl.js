const trimTrailingSlash = (value = "") => value.replace(/\/+$/, "");

export const mediaBaseURL = () => {
  const configuredMediaUrl = trimTrailingSlash(
    process.env.REACT_APP_MEDIA_LINK || ""
  );

  if (configuredMediaUrl) {
    return configuredMediaUrl;
  }

  if (typeof window !== "undefined") {
    const { hostname, origin } = window.location;

    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return "http://localhost:4000/media";
    }

    return `${trimTrailingSlash(origin)}/media`;
  }

  return "http://localhost:4000/media";
};

export const mediaURL = (path = "") => {
  const cleanPath = String(path || "").replace(/^\/+/, "");
  return cleanPath ? `${mediaBaseURL()}/${cleanPath}` : mediaBaseURL();
};
