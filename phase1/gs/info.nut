class GrainInfo extends GSInfo {
    function GetAuthor() { return "Market Universe"; }
    function GetName() { return "Grain"; }
    function GetShortName() { return "MUGR"; }
    function GetDescription() { return "Grain delivery for Market Universe"; }
    function GetVersion() { return 1; }
    function GetAPIVersion() { return "15"; }
    function GetDate() { return "2026-12-13"; }
    function CreateInstance() { return "Grain"; }
}
RegisterGS(GrainInfo());
