class MarketLab extends GSController {
    restored = false;
    last = 0;
    site = -1;
    cargo = -1;
    function Save() { return { last = last, site = site, cargo = cargo }; }
    function Load(version, data) {
        restored = true;
        last = data.last;
        site = data.site;
        cargo = data.cargo;
    }
    function SelectSite() {
        foreach (i, _ in GSIndustryList()) {
            foreach (c, v in GSIndustryType.GetProducedCargo(GSIndustry.GetIndustryType(i))) {
                if (GSIndustry.GetLastMonthProduction(i,c) > 0) { site = i; cargo = c; return; }
            }
        }
    }
    function Snapshot() {
        local pop = 0;
        foreach (town, _ in GSTownList()) pop += GSTown.GetPopulation(town);
        return { balance0 = GSCompany.GetBankBalance(0), paused = GSGame.IsPaused(), day = GSDate.GetCurrentDate(), tick = GSController.GetTick(),
                 towns = GSTown.GetTownCount(), population = pop, sites = GSIndustry.GetIndustryCount(),
                 site = site, cargo = cargo, output = GSIndustry.GetLastMonthProduction(site,cargo),
                 level = GSIndustry.GetProductionLevel(site), last = last };
    }
    function Start() {
        // Freeze the live server at its first GS decision point.
        if (GSGame.IsMultiplayer() && !GSGame.IsPaused()) GSGame.Pause();
        if (!GSGame.IsMultiplayer() && restored && GSGame.IsPaused()) GSGame.Unpause();
        local next_log = 0;
        while (true) {
            if (!GSIndustry.IsValidIndustry(site)) {
                SelectSite();
                if (!GSIndustry.IsValidIndustry(site)) { Sleep(10); continue; }
            }
            if (GSDate.GetCurrentDate() >= next_log) {
                local s = Snapshot();
                GSLog.Warning("MU " + s.tick + " " + s.day + " " + s.population + " " + s.towns + " " + s.sites + " " + s.site + " " + s.cargo + " " + s.output + " " + s.level + " " + s.last + " " + s.balance0);
                next_log = s.day + 1;
            }
            while (GSEventController.IsEventWaiting()) {
                local e = GSEventController.GetNextEvent();
                if (e.GetEventType() != GSEvent.ET_ADMIN_PORT) continue;
                local m = GSEventAdminPort.Convert(e).GetObject();
                local status = "read";
                if ("cash_probe" in m && (m.cash_probe == 123 || m.cash_probe == -123)) {
                    // Disposable test world only. No link to stock-trade proceeds.
                    status = GSCompany.ChangeBankBalance(0, m.cash_probe, GSCompany.EXPENSES_OTHER, GSMap.TILE_INVALID) ? "cash" : "failed";
                } else if ("seq" in m) {
                    status = "rejected";
                    if (m.seq == last + 1 && m.site == site && m.level >= 4 && m.level <= 128) {
                        if (GSIndustry.SetProductionLevel(site, m.level, false, null)) {
                            last = m.seq;
                            status = "applied";
                        }
                    } else if (m.seq <= last) status = "stale";
                }
                local reply = Snapshot();
                reply.status <- status;
                GSAdmin.Send(reply);
            }
            Sleep(1);
        }
    }
}
