using Sandbox.UI;

[Title( " " ), Icon( "directions_bus" ), Order( 20 )]
public sealed class BusUtilityPage : Panel, IUtilityTab
{
    BusPreferences preferences;
    UISheet sheet;
    Label warning;
    int revision;

    public BusUtilityPage()
    {
        AddClass( "tab" );
        Style.Set( "flex-direction:column;flex-grow:1;padding:20px;overflow-y:scroll;background-color:rgba(9,16,26,.97);color:#eef5ff;border-radius:12px;" );
        var title = AddChild<Label>();
        title.Text = "#eb6282.title";
        title.Style.Set( "font-size:22px;font-weight:700;color:#f5f9ff;margin-bottom:16px;" );
        preferences = new BusPreferences();
        revision = BusPreferences.Revision();
        warning = AddChild<Label>();
        warning.Style.Set( "color:#ffc479;padding:8px 16px;display:none;" );
        sheet = AddChild<UISheet>();
        sheet.Style.Set( "background-color:#141f2e;color:#eff6ff;padding:12px;border-radius:10px;" );
        sheet.Target = preferences;
        sheet.PropertyFilter = UISheet.PropertiesAndButtons;
    }

    bool tabReady;
    void ConfigureTab()
    {
        if ( Parent?.Parent?.Parent is not TabPanel tabs ) return;
        foreach ( var item in tabs.TabBar.Tabs )
        {
            if ( item.UserData != this ) continue;
            item.Text = null;
            item.Tooltip = "#eb6282.title";
            item.Style.Set( "column-gap:0px;" );
            tabReady = true;
            break;
        }
    }

    public override void Tick()
    {
        base.Tick();
        if ( !tabReady ) ConfigureTab();
        if ( revision == BusPreferences.Revision() ) return;
        revision = BusPreferences.Revision();
        warning.Text = "#eb6282.bindError";
        warning.Style.Set( preferences.Conflict ? "display:flex;" : "display:none;" );
        sheet.Rebuild();
    }
}
