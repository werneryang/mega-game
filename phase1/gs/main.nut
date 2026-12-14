class Grain extends GSController {
    function Save() { return { version = 1 }; }
    function Load(v, data) {}
    function check(ok, name) {
        if (!ok) { GSLog.Error("FAILED " + name + " " + GSError.GetLastError()); throw name; }
    }
    function Start() {
        if (GSCompany.GetBankBalance(0) < 0) { while(true) Sleep(100); }
        foreach (id, _ in GSTownList()) GSLog.Warning("TOWN "+id+" "+GSTown.GetLocation(id)+" "+GSTown.GetPopulation(id));
        local mode = GSCompanyMode(0);
        local a = GSMap.GetTileIndex(85,41);
        local b = GSMap.GetTileIndex(85,57);
        local depot = GSMap.GetTileIndex(84,46);
        GSRoad.SetCurrentRoadType(GSRoad.ROADTYPE_ROAD);
        check(GSRoad.BuildRoad(a,b),"road");
        check(GSRoad.BuildRoadStation(a,a+128,GSRoad.ROADVEHTYPE_TRUCK,GSStation.STATION_NEW),"farm");
        check(GSRoad.BuildRoadStation(b,b-128,GSRoad.ROADVEHTYPE_TRUCK,GSStation.STATION_NEW),"mill");
        check(GSRoad.BuildRoadDepot(depot,depot+1),"depot");
        check(GSRoad.BuildRoad(depot,depot+1),"junction");
        local engine = -1;
        foreach (id, _ in GSEngineList(GSVehicle.VT_ROAD)) {
            if (GSEngine.GetCargoType(id)==6 && GSEngine.GetRoadType(id)==GSRoad.ROADTYPE_ROAD) {engine=id; break;}
        }
        local trucks=[];
        for (local n=0;n<3;n++) {
            local v=GSVehicle.BuildVehicle(depot,engine);
            check(GSVehicle.IsValidVehicle(v),"truck");
            check(GSOrder.AppendOrder(v,a,GSOrder.OF_FULL_LOAD),"pickup");
            check(GSOrder.AppendOrder(v,b,GSOrder.OF_NO_LOAD),"delivery");
            check(GSVehicle.StartStopVehicle(v),"start");
            trucks.append(v);
        }
        local origin=GSDate.GetCurrentDate(), last=-1, stopped=false;
        local stops=[]; // schedule
        while (true) {
            local day=GSDate.GetCurrentDate()-origin;
            if(day!=last) {
                local halt=false;
                foreach(pair in stops) if(day>=pair[0] && day<pair[1]) halt=true;
                if(halt!=stopped) {
                    foreach(v in trucks) check(GSVehicle.StartStopVehicle(v),"switch");
                    stopped=halt;
                }
                local q=GSCargoMonitor.GetIndustryDeliveryAmount(0,6,5,true);
                local s="GRAIN "+day+" "+q+" "+GSIndustry.GetLastMonthProduction(7,6)+" "+GSCompany.GetBankBalance(0);
                foreach(v in trucks) s+=" "+GSMap.GetTileY(GSVehicle.GetLocation(v))+" "+GSVehicle.GetCargoLoad(v,6);
                GSLog.Warning(s);
                last=day;
            }
            Sleep(1);
        }
    }
}
