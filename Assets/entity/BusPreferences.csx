public sealed class BusPreferences
{
    const string KeyFile = "eb6282.keys";
    const string DefaultLayout = "ojklhpi";
    static readonly int[] generation = new int[]{ 0 };
    public static int Revision() => generation[0];
    public bool Conflict { get; private set; }
    string layout = DefaultLayout;

    public BusPreferences()
    {
        var saved = FileSystem.Data.ReadAllText( KeyFile );
        if ( saved != null && saved.Length == 7 )
        {
            layout = saved;
            for ( int i=0; i<7; i++ )
            {
                var key = saved.Substring( i, 1 );
                if ( !Allowed( key ) || saved.IndexOf( key ) != i ) layout = DefaultLayout;
            }
        }
    }

    bool Allowed( string key ) => key != null && key.Length == 1 && "abcdefghijklmnopqrstuvwxyz0123456789".Contains( key );
    public string[] Keys()
    {
        var keys = new string[7];
        for ( int i=0; i<7; i++ ) keys[i] = layout.Substring( i, 1 );
        return keys;
    }

    void SaveKeys( string[] keys )
    {
        layout = string.Join( "", keys );
        FileSystem.Data.WriteAllText( KeyFile, layout );
        Notify( false );
    }

    void Notify( bool error )
    {
        Conflict = error;
        generation[0]++;
    }

    ClientInput Binding( int index ) => new ClientInput { Key = layout.Substring( index, 1 ) };
    void Assign( int index, ClientInput input )
    {
        var key = input.Key;
        if ( !Allowed( key ) || (layout.Contains( key ) && layout.IndexOf( key ) != index)
            || Input.Keyboard.GetBoundActions( new string[]{key} ).Any() )
        {
            Notify( true );
            return;
        }
        var keys = Keys();
        keys[index] = key;
        SaveKeys( keys );
    }

    [Property, Group( "#eb6282.controls" ), Title( "#eb6282.doorBind" ), Order( 3 )]
    public ClientInput Door { get => Binding( 0 ); set => Assign( 0, value ); }
    [Property, Group( "#eb6282.controls" ), Title( "#eb6282.leftBind" ), Order( 4 )]
    public ClientInput Left { get => Binding( 1 ); set => Assign( 1, value ); }
    [Property, Group( "#eb6282.controls" ), Title( "#eb6282.both" ), Order( 5 )]
    public ClientInput Hazards { get => Binding( 2 ); set => Assign( 2, value ); }
    [Property, Group( "#eb6282.controls" ), Title( "#eb6282.rightBind" ), Order( 6 )]
    public ClientInput Right { get => Binding( 3 ); set => Assign( 3, value ); }
    [Property, Group( "#eb6282.controls" ), Title( "#eb6282.horn" ), Order( 7 )]
    public ClientInput Horn { get => Binding( 4 ); set => Assign( 4, value ); }
    [Property, Group( "#eb6282.controls" ), Title( "#eb6282.beam" ), Order( 8 )]
    public ClientInput Beam { get => Binding( 5 ); set => Assign( 5, value ); }
    [Property, Group( "#eb6282.controls" ), Title( "#eb6282.camera" ), Order( 9 )]
    public ClientInput Camera { get => Binding( 6 ); set => Assign( 6, value ); }

    [Button, Title( "#eb6282.resetKeys" ), Group( "#eb6282.controls" ), Order( 11 )]
    public void ResetKeys()
    {
        layout = DefaultLayout;
        SaveKeys( Keys() );
    }
}
