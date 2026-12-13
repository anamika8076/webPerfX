
import { Request, Response } from "express";
import { getPageSpeedReport } from "../services/pagespeed.service";
import { analyzePerformance } from "../services/ai.service";

export const analyzeWebsite = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { url, strategy = "mobile" } = req.body;

    // Validate request body
    if (!url || typeof url !== "string") {
      res.status(400).json({
        success: false,
        message: "Website URL is required",
      });
      return;
    }

    if (!["mobile", "desktop"].includes(strategy)) {
      res.status(400).json({
        success: false,
        message: "Strategy must be mobile or desktop",
      });
      return;
    }

    // Step 1: Fetch website performance report
    const report = await getPageSpeedReport(url, strategy);

    // Step 2: Send performance data to Groq AI
    const aiInsights = await analyzePerformance({
      scores: report.scores,
      metrics: report.metrics,
      opportunities: report.opportunities,
    });

    // Step 3: Send final response
    res.status(200).json({
      success: true,
      message: "Website analysis completed successfully",
      data: {
        ...report,
        aiInsights,
      },
    });
  } catch (error) {
    console.error("Website analysis error:", error);

    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Something went wrong during analysis",
    });
  }
};
