import { Controller, Get, Module, Query } from "@nestjs/common";

@Controller("marketplace")
class MarketplaceController {
  @Get("overview")
  getOverview(@Query("country") country?: string) {
    return {
      platform: "RAVENPORT",
      country: country?.toUpperCase() ?? null,
      categories: [
        "agriculture", "general-goods", "transport",
        "services", "digital", "property",
      ],
      message: "Marketplace API foundation is online. Connect authenticated database queries before serving live records.",
    };
  }
}

@Module({ controllers: [MarketplaceController] })
export class MarketplaceModule {}
