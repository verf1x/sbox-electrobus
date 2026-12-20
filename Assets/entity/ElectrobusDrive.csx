public sealed class ElectrobusDrive : Component, IPlayerControllable
{
    [Sync] public bool Open { get; set; }
    [Sync] public float Turn { get; set; }
    const float KmhPerUnit = .09144f;
    const float MaxForwardSpeed = 100f / KmhPerUnit;
    Rigidbody body;
    BaseChair seat;
    GameObject[] doors, wheels;
    GameObject steering;
    TextRenderer display, powerGauge, brakeGauge;
    [Sync] public int Effort { get; set; }
    float settleView;

    TextRenderer Gauge( string name, float y )
    {
        var g = new GameObject( true, name );
        g.Parent = GameObject;
        g.LocalPosition = new Vector3( 209.38f, y, 53.15f );
        g.LocalRotation = Rotation.Identity;
        var text = g.Components.Create<TextRenderer>();
        text.Color = Color.White;
        text.FontSize = 64;
        text.Scale = .014f;
        return text;
    }
    GameObject speedNeedle, loadNeedle;
    GameObject Needle( float y )
    {
        var g = new GameObject( true, "Dial needle" );
        g.Parent = GameObject;
        g.LocalPosition = new Vector3( 209.36f, y, 55.08f );
        g.Components.Create<ModelRenderer>().Model = Model.Load( "eb6282/needle.vmdl" );
        return g;
    }

    float slide, spin;
    float pedal, steer;
    bool brake;

    protected override void OnStart()
    {
        body = GetComponent<Rigidbody>();
        var driverSeat = GameObject.Children.FirstOrDefault( x => x.Name == "Driver chair" );
        seat = driverSeat.IsValid() ? driverSeat.GetComponent<BaseChair>() : GetComponent<BaseChair>();
        seat.SeatPosition.LocalPosition = new Vector3( 187, 24.5f, 20 );
        seat.TooltipTitle = "#eb6282.drive";
        seat.EyePosition.LocalPosition = new Vector3( 180, 24.5f, 68 );
        var dash = new GameObject( true, "Speedometer" );
        dash.Parent = GameObject;
        dash.LocalPosition = new Vector3( 209.38f, 24.5f, 55.18f );
        dash.LocalRotation = Rotation.Identity;
        display = dash.Components.Create<TextRenderer>();
        display.Color = Color.White;
        display.FontSize = 64;
        display.Scale = .034f;
        doors = GameObject.Children.Where( x => x.Name.StartsWith( "Door" ) ).ToArray();
        wheels = GameObject.Children.Where( x => x.Name.StartsWith( "Wheel" ) ).ToArray();
        steering = GameObject.Children.First( x => x.Name == "Steering" );
    }

    [Sync] public bool Headlights { get; set; }
    [Sync] public bool Honking { get; set; }
    [Sync] public bool Flash { get; set; }
    [Sync] public bool Braking { get; set; }
    [Sync] public int Signal { get; set; }
    float pulse, hornHold;
    int previous;
    SoundHandle horn;
    GameObject lamps, left, right, stops;

    // ControlSystem may select a passenger first. Only the driver's inputs count.
    void IPlayerControllable.OnControl() { }

    void ReadControls()
    {
        var driver = seat.GetOccupant();
        var c = driver.IsValid() ? driver.Network.Owner : null;
        pedal = (c?.Down("Forward") == true ? 1 : 0) - (c?.Down("Backward") == true ? 1 : 0);
        steer = (c?.Down("Left") == true ? 1 : 0) - (c?.Down("Right") == true ? 1 : 0);
        brake = c?.Down("Jump") == true;
        if ( c == null ) previous = 0;
        Flash = Signal != 0 && pulse < .42f;
        pulse = (pulse + Time.Delta) % .84f;
        hornHold -= Time.Delta;
        Honking = c != null && hornHold > 0;
    }

    // Dedicated physical keys. Keep the Sandbox movement actions for WASD and braking.
    int lastRevision = -1;
    void LoadBindings()
    {
        lastRevision = BusPreferences.Revision();
        var bindings = new BusPreferences().Keys();
        doorButton = Physical( bindings[0] );
        leftButton = Physical( bindings[1] );
        hazardButton = Physical( bindings[2] );
        rightButton = Physical( bindings[3] );
        hornButton = Physical( bindings[4] );
        beamButton = Physical( bindings[5] );
        chase.ViewInput = Physical( bindings[6] );
    }

    ClientInput Physical( string key ) => new ClientInput { Key = key.ToLower() };
    ClientInput doorButton, hornButton, beamButton, leftButton, hazardButton, rightButton;
    int sentKeys;
    float heartbeat;

    void LocalControls()
    {
        int keys = (doorButton.LocalDown() ? 1 : 0) | (beamButton.LocalDown() ? 2 : 0)
            | (leftButton.LocalDown() ? 4 : 0) | (hazardButton.LocalDown() ? 8 : 0)
            | (rightButton.LocalDown() ? 16 : 0) | (hornButton.LocalDown() ? 32 : 0);
        heartbeat -= Time.Delta;
        if ( keys == sentKeys && (keys == 0 || heartbeat > 0) ) return;
        sentKeys = keys;
        heartbeat = .12f;
        DriverButtons( keys );
    }

    [Rpc.Host]
    void DriverButtons( int keys )
    {
        if ( !seat.IsValid() || !body.IsValid() ) return;
        var driver = seat.GetOccupant();
        if ( !driver.IsValid() || Rpc.Caller != driver.Network.Owner ) return;
        if ( (keys & 32) != 0 ) hornHold = .28f;
        else hornHold = hornHold.Clamp( 0, .1f );
        int pressed = keys & ~previous;
        previous = keys;
        if ( (pressed & 1) != 0 && body.Velocity.Length < 6 ) Open = !Open;
        if ( (pressed & 2) != 0 ) Headlights = !Headlights;
        int choice = (pressed & 8) != 0 ? 2 : (pressed & 4) != 0 ? 1 : (pressed & 16) != 0 ? 3 : 0;
        if ( choice != 0 )
        {
            Signal = Signal == choice ? 0 : choice;
            pulse = 0;
        }
    }

    GameObject LightModel( string name )
    {
        var g = new GameObject( true, name );
        g.Parent = GameObject;
        g.LocalPosition = Vector3.Zero;
        g.LocalRotation = Rotation.Identity;
        g.Components.Create<ModelRenderer>().Model = Model.Load( "eb6282/" + name + ".vmdl" );
        return g;
    }

    GameObject warning, doorLight, strip;
    void Glow( GameObject parent, Vector3 position, Color color, float radius )
    {
        var g = new GameObject( true, "Road reflection" );
        g.Parent = parent;
        g.LocalPosition = position;
        bool lateral = System.MathF.Abs( position.y ) > 48;
        float yaw = lateral ? (position.y > 0 ? 90 : -90) : position.x < 0 ? 180 : (position.y > 0 ? 24 : -24);
        g.LocalRotation = Rotation.From( lateral ? 38 : 26, yaw, 0 );
        var light = g.Components.Create<SpotLight>();
        light.ConeInner = 42;
        light.ConeOuter = 68;
        light.Radius = radius;
        light.LightColor = color;
        light.Shadows = false;
    }

    void UpdateLights()
    {
        if ( !lamps.IsValid() )
        {
            lamps = LightModel( "lampbeam" );
            left = LightModel( "lampleft" );
            right = LightModel( "lampright" );
            stops = LightModel( "lampstop" );
            for ( int s = -1; s <= 1; s += 2 )
            {
                var g = new GameObject( true, "Low beam" );
                g.Parent = lamps;
                g.LocalPosition = new Vector3( 228, s * 37, 32 );
                g.LocalRotation = Rotation.From( 4, s * 3, 0 );
                var l = g.Components.Create<SpotLight>();
                l.Radius = 1400;
                l.ConeInner = 14;
                l.ConeOuter = 33;
                l.LightColor = Color.White * 24;
                l.Shadows = false;
            }
        }
        if ( !strip.IsValid() ) strip = LightModel( "lampstrip" );
        if ( !warning.IsValid() )
        {
            warning = LightModel( "lampwarning" );
            doorLight = LightModel( "lampdoors" );
            for ( int side = -1; side <= 1; side += 2 )
            {
                var amber = new Color( 1, .31f, .025f ) * 5;
                var group = side == 1 ? left : right;
                Glow( group, new Vector3( 228, side * 46, 37 ), amber, 102 );
                Glow( group, new Vector3( -241, side * 46, 43 ), amber, 102 );
                // GLB light islands 285–295, projected outwards beyond the skin.
                var markers = side > 0
                    ? new float[]{ 153.4f, 49.68f, -29.82f, -131.67f }
                    : new float[]{ 153.4f, 58.94f, -42.54f };
                foreach ( var x in markers )
                    Glow( group, new Vector3( x, side * 49, 23.84f ), amber * .44f, 78 );
                Glow( group, new Vector3( 153.4f, side * 49, 42.46f ), amber * .34f, 96 );
                Glow( group, new Vector3( -218.7f, side * 49, side > 0 ? 39.78f : 38.17f ), amber * .65f, 98 );
                Glow( stops, new Vector3( -241, side * 42, 34 ), Color.Red * 4, 87 );
            }
        }
        warning.Enabled = Signal == 2 && Flash;
        doorLight.Enabled = Open || slide > 0;
        lamps.Enabled = Headlights;
        stops.Enabled = Braking;
        left.Enabled = Flash && (Signal == 1 || Signal == 2);
        right.Enabled = Flash && (Signal == 3 || Signal == 2);
    }

    PlayerController posed;
    void ReleaseHands()
    {
        if ( posed.IsValid() && posed.Renderer.IsValid() )
        {
            posed.Renderer.Animation.Parameters.TrySet( "ik.hand_left.enabled", false );
            posed.Renderer.Animation.Parameters.TrySet( "ik.hand_right.enabled", false );
        }
        posed = null;
    }

    float hornReach;
    void AnimateDriver()
    {
        var driver = seat.GetOccupant();
        if ( driver != posed ) ReleaseHands();
        if ( !driver.IsValid() || !driver.Renderer.IsValid() ) return;
        posed = driver;
        hornReach = hornReach.Approach( Honking ? 1 : 0, Time.Delta * 7 );
        Grip( 1, "ik.hand_left" );
        Grip( -1, "ik.hand_right" );
    }

    void Grip( int side, string id )
    {
        // Stagger the releases so one hand always stays on the rim.
        float a = (Turn * 270 + 960 + 60 + side * 20) % 120 - 60;
        float t = ((a - 30) / 30).Clamp( 0, 1 );
        float lift = 4 * t * (1 - t);
        a -= 120 * t * t * (3 - 2 * t);
        var axis = new Vector3( -.6f, 0, .8f );
        var rot = Rotation.FromAxis( axis, a - side * 37 );
        var pos = steering.LocalPosition + rot * new Vector3( 1.25f, side * 9.55f, .94f ) + axis * (3.05f + 3 * lift);
        if ( side < 0 && hornReach > 0 )
        {
            float h = hornReach * hornReach * (3 - 2 * hornReach);
            var pad = steering.LocalPosition + axis * 2.8f - Vector3.Left * 1.5f;
            pos = pos + (pad - pos) * h + axis * (9 * h * (1 - h));
        }
        var target = WorldTransform.ToWorld( new Transform( pos, rot * Rotation.FromPitch( -27 ) * Rotation.FromRoll( side > 0 ? 14 : 16 ) * new Rotation( .5f, .35352f, -.5f, .61236f ) ) );
        var r = posed.Renderer;
        r.Animation.Parameters.TrySet( id, r.WorldTransform.ToLocal( target ) );
        r.Animation.Parameters.TrySet( id + ".enabled", true );
    }

    protected override void OnFixedUpdate()
    {
        if ( !body.IsValid() ) return;
        slide = slide.Approach( Open ? 1f : 0f, Time.Delta * 0.85f );
        var travel = ((slide - .2f) / .8f).Clamp( 0, 1 );
        foreach ( var door in doors )
        {
            var side = door.Name.EndsWith( "_-1" ) ? -1 : 1;
            var center = door.Name.StartsWith( "Door0" ) ? -163.94f : door.Name.StartsWith( "Door2" ) ? 186.26f : -3.72f;
            door.LocalPosition = new Vector3( center + side * (13.19f + 26.4f * travel * travel * (3 - 2 * travel)), -45.67f - 6 * (slide * 5).Clamp( 0, 1 ), 53.94f );
        }
        if ( IsProxy ) return;
        ReadControls();
        var forward = WorldRotation.Forward;
        var up = WorldRotation.Up;
        var speed = body.Velocity.Dot( forward );
        var parked = !seat.GetOccupant().IsValid() || Open || slide > 0;
        Turn = Turn.Approach( parked ? 0 : steer, Time.Delta * 1.45f );
        var stopping = parked || brake || pedal * speed < -2;
        Braking = brake || Open || (stopping && System.MathF.Abs( speed ) > 6);
        // Taper only near the forward speed limit, keeping the original motor force.
        float traction = pedal > 0 ? (MaxForwardSpeed * pedal - speed) * 12f : 155f * pedal - speed;
        float acceleration = stopping ? (-speed * 10).Clamp( -220, 220 )
            : pedal == 0 ? (-speed * 2).Clamp( -31, 31 )
            : traction.Clamp( -79, 79 );

        // Signed fraction of commanded motor or braking force.
        bool slowing = speed * acceleration < 0;
        Effort = (int)(100 * System.MathF.Abs( acceleration ) / (slowing ? -220f : 79f));

        // Four independent springs. Rest height 41.4 in, droop 7.6 in.
        foreach ( var wheel in wheels )
        {
            var p = wheel.LocalPosition;
            var mount = WorldTransform.PointToWorld( p.WithZ( 40 ) );
            var hit = Scene.Trace.Ray( mount, mount - up * 49 ).IgnoreGameObjectHierarchy( GameObject ).Run();
            if ( !hit.Hit || hit.Normal.Dot( up ) < .35f ) continue;
            var velocity = body.GetVelocityAtPoint( mount );
            var spring = (800 + (41.4f - hit.Distance) * 128 - velocity.Dot( up ) * 19).Clamp( 0, 4000 );
            var heading = WorldRotation * Rotation.FromYaw( p.x > 0 ? Angle( speed ) : 0 );
            var lateral = (-velocity.Dot( heading.Left ) * 12).Clamp( -470, 470 );
            var force = hit.Normal * spring + heading.Left * lateral + heading.Forward * acceleration;
            body.ApplyForceAt( mount, force * (body.Mass * .25f) );
        }
    }

    float Angle( float speed ) => Turn * 38 / (1 + System.MathF.Abs( speed ) * .0025f);

    SoundHandle motor;
    bool lastOpen;

    SoundHandle PlayAtBus( string path, float volume )
    {
        var file = SoundFile.Load( path );
        if ( !file.IsValid() ) return null;
        var sound = Sound.PlayFile( file, volume, 1f );
        if ( sound is null ) return null;
        sound.Position = WorldPosition;
        sound.ListenLocal = false;
        sound.SpacialBlend = 1;
        sound.Distance = 1700;
        return sound;
    }

    void UpdateSounds( float speed )
    {
        if ( Honking && (horn is null || !horn.IsPlaying) ) horn = PlayAtBus( "eb6282/horn.vsnd", .85f );
        if ( horn is not null && horn.IsPlaying )
        {
            horn.Position = WorldTransform.PointToWorld( new Vector3( 220, 0, 30 ) );
            if ( !Honking ) horn.Stop();
        }
        if ( lastOpen != Open )
        {
            lastOpen = Open;
            PlayAtBus( Open ? "eb6282/open.vsnd" : "eb6282/close.vsnd", .68f );
        }
        if ( speed > 8 && (motor is null || !motor.IsPlaying) )
            motor = PlayAtBus( "eb6282/traction.vsnd", .1f );
        if ( motor is null || !motor.IsPlaying ) return;
        motor.Position = WorldPosition;
        motor.Pitch = .62f + speed * .0024f;
        motor.Volume = (speed / 220).Clamp( 0, .45f );
    }

    protected override void OnDestroy()
    {
        LeaveView();
        motor?.Stop();
        horn?.Stop();
        ReleaseHands();
    }
    CameraEntity chase;
    BusView hud;
    PlayerController localDriver;
    bool previousView, hidden, arms, firstAnim;
    float orbit, elevation = 15;

    CameraComponent filtered;
    bool addedFilter;
    void ClearFilter()
    {
        if ( addedFilter && filtered.IsValid() ) filtered.RenderExcludeTags.Remove( "viewmodel" );
        filtered = null;
        addedFilter = false;
    }

    void LeaveView()
    {
        ClearFilter();
        if ( localDriver.IsValid() )
        {
            localDriver.ThirdPerson = previousView;
            localDriver.HideBodyInFirstPerson = hidden;
            localDriver.ShowArmsInFirstPerson = arms;
            localDriver.UseFirstPersonAnimation = firstAnim;
        }
        if ( chase.IsValid() ) chase.GameObject.Destroy();
        if ( hud.IsValid() ) hud.GameObject.Destroy();
        localDriver = null;
    }

    void UpdateView( float speed, int kmh )
    {
        var driver = seat.GetOccupant();
        if ( !driver.IsValid() || driver.IsProxy )
        {
            if ( localDriver is not null ) LeaveView();
            return;
        }
        if ( driver != localDriver || !hud.IsValid() )
        {
            LeaveView();
            localDriver = driver;
            previousView = driver.ThirdPerson;
            hidden = driver.HideBodyInFirstPerson;
            arms = driver.ShowArmsInFirstPerson;
            firstAnim = driver.UseFirstPersonAnimation;
            driver.ThirdPerson = false;
            settleView = .1f;
            var ui = new GameObject( true, "Driver HUD" );
            ui.Components.Create<ScreenPanel>().ZIndex = 35;
            hud = ui.Components.Create<BusView>();
            var mount = new GameObject( true, "Bus camera" );
            mount.Parent = GameObject;
            chase = mount.Components.Create<CameraEntity>();
            LoadBindings();
            chase.Fov = 78;
            orbit = 0;
            elevation = 15;
        }

        // The chase camera still uses the first-person player controller.
        bool external = CameraViewSystem.Get( Scene )?.ActiveCamera == chase;
        driver.HideBodyInFirstPerson = !external;
        driver.ShowArmsInFirstPerson = external;
        driver.UseFirstPersonAnimation = false;

        // Some first-person addons leave a viewmodel copy at the boarding position.
        if ( filtered != Scene.Camera )
        {
            ClearFilter();
            filtered = Scene.Camera;
            addedFilter = filtered.IsValid() && !filtered.RenderExcludeTags.Has( "viewmodel" );
        }
        if ( addedFilter && filtered.IsValid() ) filtered.RenderExcludeTags.Add( "viewmodel" );

        if ( settleView > 0 )
        {
            settleView -= Time.Delta;
            if ( settleView <= 0 ) driver.EyeAngles = new Angles( 21, 0, 0 );
        }
        if ( lastRevision != BusPreferences.Revision() ) LoadBindings();
        LocalControls();
        hud.Lights( Signal, Flash, Headlights );
        hud.Show( kmh, speed < -4 ? "R" : (kmh == 0 ? "N" : "D"), Open, slide );

        if ( external )
        {
            orbit += Input.AnalogLook.yaw;
            elevation = (elevation + Input.AnalogLook.pitch).Clamp( 2, 68 );
        }
        var look = Rotation.From( elevation, WorldRotation.Angles().yaw + orbit, 0 );
        var target = WorldPosition + Vector3.Up * 62;
        var hit = Scene.Trace.Sphere( 9, target, target + look.Backward * 502 )
            .IgnoreGameObjectHierarchy( GameObject ).WithTag( "world" ).Run();
        chase.WorldPosition = hit.EndPosition;
        chase.WorldRotation = look;
    }


    protected override void OnUpdate()
    {
        if ( !body.IsValid() ) return;
        var speed = body.Velocity.Dot( WorldRotation.Forward );
        int kmh = (int)(System.MathF.Abs( speed ) * KmhPerUnit + .5f);

        UpdateView( speed, kmh );
        UpdateSounds( System.MathF.Abs( speed ) );
        spin = (spin + speed * Time.Delta * 2.865f) % 360;
        foreach ( var wheel in wheels )
            wheel.LocalRotation = Rotation.FromYaw( wheel.LocalPosition.x > 0 ? Angle( speed ) : 0 ) * Rotation.FromPitch( spin );
        if ( display.IsValid() )
        {
            if ( !powerGauge.IsValid() ) powerGauge = Gauge( "Traction", 30.31f );
            if ( !brakeGauge.IsValid() ) brakeGauge = Gauge( "Brake", 18.69f );
            if ( !speedNeedle.IsValid() ) speedNeedle = Needle( 30.31f );
            if ( !loadNeedle.IsValid() ) loadNeedle = Needle( 18.69f );
            speedNeedle.LocalRotation = Rotation.FromRoll( -135f + 2.7f * kmh.Clamp( 0, 100 ) );
            loadNeedle.LocalRotation = Rotation.FromRoll( -135f + 2.7f * System.MathF.Abs( Effort ) );
            powerGauge.Text = speed < -4 ? "R" : (kmh == 0 ? "N" : "D");
            brakeGauge.Text = $"{Effort}%";
            display.Text = kmh.ToString();
        }
        steering.LocalPosition = new Vector3( 201, 24.5f, 47.6f );
        steering.LocalRotation = Rotation.FromAxis( new Vector3( -.6f, 0, .8f ), Turn * 270 );
        AnimateDriver();
        UpdateLights();
    }

}
