import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { ROUTE_META, SITE_ORIGIN } from "@/routes/routeMeta";

const RouteMetadataUpdater = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const match =
      ROUTE_META.find((r) => r.path === pathname) ||
      ROUTE_META.find((r) => r.path !== "/" && pathname.startsWith(r.path));

    const desc =
      match?.desc ||
      "A collaborative academic notes, exam papers, digital library, and career guidance platform for Amrita Sai Institute of Science and Technology students.";

    document.title = "Amrita Sai Interactive — CampusOrbit";

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute("content", desc);

    const canonicalLink = document.querySelector('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.setAttribute("href", `${SITE_ORIGIN}${pathname}`);
    }
  }, [pathname]);

  return null;
};

export default RouteMetadataUpdater;
