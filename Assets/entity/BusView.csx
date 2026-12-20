public sealed class BusView : PanelComponent
{
    Sandbox.UI.Label number, gear, state, bus, openBus, left, right, beam;
    Sandbox.UI.Label[] keys;
    Sandbox.UI.Panel arc;
    int revision = -1;
    int previous = -1, lastSpeed = -1, lastDoor = -1;

    Sandbox.UI.Label Label( string text, string style )
    {
        var label = Panel.AddChild<Sandbox.UI.Label>();
        label.Text = text;
        label.Style.Set( "position:absolute;font-family:Roboto;font-weight:500;color:#f2f7ff;" + style );
        return label;
    }

    protected override void OnStart()
    {
        lastDoor = lastSpeed = previous = -1;
        revision = -1;
        Panel.Style.Set( "position:absolute;bottom:40px;right:40px;width:478px;height:181px;background-color:rgba(5,18,32,.65);border-radius:24px;pointer-events:none;" );
        number = Label( "", "left:17px;top:26px;width:121px;text-align:center;font-size:64px;font-weight:600;letter-spacing:-3px;" );
        gear = Label( "", "left:167px;top:23px;font-size:32px;font-weight:700;color:#7ce6ff;" );
        Label( "#eb6282.unit", "left:167px;top:66px;font-size:21px;color:#c2d7e7;" );
        Label( "", "left:232px;top:25px;height:67px;width:1px;background-color:rgba(195,229,255,.28);" );
        string outline = "left:266px;top:22px;width:176px;height:46px;background-size:100% 100%;";
        bus = Label( "", outline + "background-image:url(eb6282/doorsclosed.png);" );
        openBus = Label( "", outline + "background-image:url(eb6282/doorsopen.png);opacity:0;" );
        left = Label( "", "left:251px;top:36px;width:6px;height:22px;border-radius:3px;background-color:#ffb94e;opacity:0;" );
        right = Label( "", "left:451px;top:36px;width:6px;height:22px;border-radius:3px;background-color:#ffb94e;opacity:0;" );
        state = Label( "", "left:239px;top:72px;width:230px;text-align:center;font-size:20px;" );
        beam = Label( "", "left:165px;top:11px;width:26px;height:4px;border-radius:2px;background-color:#79e6ff;opacity:0;" );
        // Clip the rotating semicircle at its diameter.
        var mask = Panel.AddChild<Sandbox.UI.Panel>();
        mask.Style.Set( "position:absolute;left:11px;top:10px;width:132px;height:66px;overflow:hidden;" );
        const string layer = "position:absolute;left:0px;top:0px;width:132px;height:132px;flex-shrink:0;background-size:100% 100%;";
        mask.AddChild<Sandbox.UI.Panel>().Style.Set( layer + "background-image:url(eb6282/speedtrack.png);opacity:.32;" );
        arc = mask.AddChild<Sandbox.UI.Panel>();
        arc.Style.Set( layer + "background-image:url(eb6282/speedfill.png);transform-origin:50% 50%;transform:rotate(-180deg);" );
        Label( "", "left:23px;top:113px;width:432px;height:1px;background-color:rgba(195,229,255,.21);" );
        keys = new Sandbox.UI.Label[7];
        int[] order = new int[]{ 1, 2, 3, 5, 0, 4, 6 };
        for ( int i=0; i<order.Length; ++i )
        {
            int id = order[i];
            int x = 47 + 64 * i;
            Label( "", $"left:{x-12}px;top:124px;width:24px;height:24px;background-image:url(eb6282/control{id}.png);background-size:100% 100%;" );
            keys[id] = Label( "", $"left:{x-20}px;top:149px;width:40px;text-align:center;font-weight:600;font-size:17px;color:#c0d8e9;" );
        }
        UpdateKeys();
    }

    void UpdateKeys()
    {
        if ( revision == BusPreferences.Revision() ) return;
        revision = BusPreferences.Revision();
        var bindings = new BusPreferences().Keys();
        for ( int i=0; i<keys.Length; i++ ) keys[i].Text = bindings[i].ToUpper();
    }

    void UpdateDial( int speed )
    {
        int angle = (speed.Clamp( 0, 100 ) * 180 + 50) / 100 - 180;
        arc.Style.Set( $"transform:rotate({angle}deg);" );
    }

    public void Lights( int signal, bool blink, bool lights )
    {
        if ( left is null ) return;
        int code = signal + (blink ? 4 : 0) + (lights ? 8 : 0);
        if ( previous == code ) return;
        previous = code;
        left.Style.Set( blink && (signal == 1 || signal == 2) ? "opacity:1;" : "opacity:0;" );
        right.Style.Set( blink && (signal == 3 || signal == 2) ? "opacity:1;" : "opacity:0;" );
        beam.Style.Set( lights ? "opacity:1;" : "opacity:0;" );
    }

    public void Show( int speed, string mode, bool open, float slide )
    {
        if ( number is null ) return;
        if ( keys is null || arc is null ) return;
        UpdateKeys();
        if ( lastSpeed != speed )
        {
            number.Text = speed.ToString();
            UpdateDial( speed );
        }
        lastSpeed = speed;
        gear.Text = mode;
        int phase = open ? (slide >= 1 ? 2 : 1) : (slide > 0 ? 3 : 0);
        if ( lastDoor == phase ) return;
        lastDoor = phase;
        state.Text = phase == 0 ? "#eb6282.shut" : phase == 1 ? "#eb6282.opening"
            : phase == 2 ? "#eb6282.unlocked" : "#eb6282.closing";
        bus.Style.Set( phase == 0 ? "opacity:1;" : "opacity:0;" );
        openBus.Style.Set( phase == 0 ? "opacity:0;" : "opacity:1;" );
    }
}
