
import axios from "axios";

// Google PageSpeed Insights API endpoint
const PAGESPEED_API_URL =
  "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

// Supported testing strategies
export type Strategy = "mobile" | "desktop";

// Type for the API response structure we use
interface PageSpeedResponse {
  lighthouseResult: {
    categories: {
      performance: { score: number | null };
      accessibility: { score: number | null };
      "best-practices": { score: number | null };
      seo: { score: number | null };
    };

    audits: Record<
      string,
      {
        id: string;
        title: string;
        description?: string;
        displayValue?: string;
        numericValue?: number;
        details?: {
          type?: string;
          overallSavingsMs?: number;
        };
      }
    >;
  };
}

// Convert Lighthouse score (0-1) into percentage (0-100)
const formatScore = (score: number | null) => {
  return score === null ? null : Math.round(score * 100);
};

// Main PageSpeed analysis function
export const getPageSpeedReport = async (
  url: string,
  strategy: Strategy = "mobile"
) => {
  const apiKey = process.env.PAGESPEED_API_KEY;

  // Check API key
  if (!apiKey) {
    throw new Error("PageSpeed API key is missing");
  }

  // Validate website URL
  let websiteUrl: URL;

  try {
    websiteUrl = new URL(url);
  } catch {
    throw new Error("Please provide a valid website URL");
  }

  if (
    !["http:", "https:"].includes(websiteUrl.protocol) ||
    websiteUrl.username ||
    websiteUrl.password
  ) {
    throw new Error("Only valid HTTP or HTTPS URLs are allowed");
  }

  // Prepare API parameters
  const params = new URLSearchParams();

  params.append("url", websiteUrl.toString());
  params.append("key", apiKey);
  params.append("strategy", strategy);

  // Request all four Lighthouse categories
  const categories = [
    "performance",
    "accessibility",
    "best-practices",
    "seo",
  ];

  categories.forEach((category) => {
    params.append("category", category);
  });

  // Send request to Google PageSpeed Insights
  const response = await axios.get<PageSpeedResponse>(
    PAGESPEED_API_URL,
    {
      params,
      timeout: 60000,
    }
  );

  // Extract Lighthouse data
  const lighthouse = response.data.lighthouseResult;

  const audits = lighthouse.audits;
  const scores = lighthouse.categories;

  // Extract important performance metrics
  const metrics = {
    fcp: audits["first-contentful-paint"]?.displayValue ?? null,

    lcp: audits["largest-contentful-paint"]?.displayValue ?? null,

    cls: audits["cumulative-layout-shift"]?.displayValue ?? null,

    tbt: audits["total-blocking-time"]?.displayValue ?? null,

    speedIndex: audits["speed-index"]?.displayValue ?? null,

    inp: audits["interaction-to-next-paint"]?.displayValue ?? null,
  };

  // Extract optimization opportunities
  const opportunities = Object.values(audits)
    .filter((audit) => audit.details?.type === "opportunity")
    .map((audit) => ({
      id: audit.id,
      title: audit.title,
      description: audit.description ?? "",
      displayValue: audit.displayValue ?? null,
      estimatedSavings:
        audit.details?.overallSavingsMs ?? null,
    }));

  // Return clean and structured data
  return {
    url: websiteUrl.toString(),

    strategy,

    scores: {
      performance: formatScore(scores.performance.score),

      accessibility: formatScore(scores.accessibility.score),

      bestPractices: formatScore(scores["best-practices"].score),

      seo: formatScore(scores.seo.score),
    },

    metrics,

    opportunities,

    analyzedAt: new Date(),
  };
};
