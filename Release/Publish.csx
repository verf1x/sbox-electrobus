// Run via sbox-cli inside the isolated release project.
const ulong id = 3859289942UL;
var p = Project.Current;
var dir = System.IO.Path.GetDirectoryName(p.ConfigFilePath);
var desc = System.IO.File.ReadAllText(System.IO.Path.Combine(dir,"description.txt")).Trim();
var version = System.IO.File.ReadAllText(System.IO.Path.Combine(dir,"version.txt")).Trim();
if (Editor.ProjectPublisher.GetSavedWorkshopItemId(p)!=id || !Editor.ProjectPublisher.PublishesOnlyToWorkshop(p))
    return "Invalid Workshop target";
var current = await Editor.ProjectPublisher.GetWorkshopItemInfoAsync(id);
if (current.Title!="Electrobus" || current.Visibility!=Storage.Visibility.Public) return "Unexpected Workshop item";
if (current.Description?.Replace("\r","").Trim()==desc.Replace("\r","")) return "Already published";
var match=System.Text.RegularExpressions.Regex.Match(current.Description??"", @"Electrobus v(\d+\.\d+\.\d+)");
if (match.Success && System.Version.Parse(match.Groups[1].Value)>=System.Version.Parse(version)) return "Refusing to overwrite version";
var prop=Model.Load("eb6282/electrobus_6282.vmdl");
if (prop.IsError || prop.Physics?.Parts.Count!=1 || !SpawnlistResource.GetVisible().Any(x=>x.ResourcePath=="spawnlists/eb6282.spawn")
    || ResourceLibrary.Get<ScriptedEntity>("entity/electrobus.sent")?.Prefab==null) return "Invalid bus assets";
var pub=await Editor.ProjectPublisher.FromProject(p,false,default);
pub.SetWorkshopItem(id);
pub.SetWorkshopVisibility(Storage.Visibility.Public);
pub.SetWorkshopDetails("Electrobus",new[]{"Vehicle"});
pub.Manifest.Description=desc;
pub.Manifest.Summary="Это электробус. This is an electric bus.";
pub.SetChangeDetails("Electrobus v"+version,"https://github.com/verf1x/sbox-electrobus/releases/tag/v"+version);
await pub.SetThumbnail(System.IO.File.ReadAllBytes(System.IO.Path.Combine(dir,"Cover.jpg")));
var files=pub.Files.Select(f=>f.Name.ToLowerInvariant()).ToArray();
var required=new[]{"entity/electrobusdrive.csx","entity/buspreferences.csx","entity/busutilitypage.csx","entity/busview.csx","entity/electrobus.sent_c","entity/electrobus.prefab_c","entity/eb6282.lang_c","eb6282/electrobus_6282.vmdl_c","spawnlists/eb6282.spawn_c","eb6282/doorsclosed.png","eb6282/doorsopen.png","eb6282/speedtrack.png","eb6282/speedfill.png"}.Concat(Enumerable.Range(0,7).Select(i=>"eb6282/control"+i+".png"));
if (required.Except(files).Any() || pub.Manifest.Errors.Any()) return "Invalid package";
await pub.PrePublish(default);
if (pub.WorkshopTargetItemId!=id || !string.IsNullOrEmpty(pub.WorkshopWarning) || pub.WorkshopFileCount<79) return "PrePublish failed";
if (!System.IO.File.Exists(System.IO.Path.Combine(dir,"publish.flag"))) return "Dry run OK";
// The editor keeps the previous Steam description on updates. Set it on
// the same Steam submission as the compiled content, after editor defaults.
var flags=System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic;
var submit=typeof(Editor.ProjectPublisher).GetProperty("WorkshopSubmit",flags);
var original=(Delegate)submit.GetValue(pub);
Func<ulong,string,bool,object,string,Task<ulong>> withDescription=async(target,path,micro,configure,note)=>{
    if(target!=id || micro) throw new Exception("Unexpected Workshop target");
    Action<object> setup=item=>{
        ((Delegate)configure).DynamicInvoke(item);
        var type=item.GetType();
        type.GetMethod("SetDescription").Invoke(item,new object[]{desc});
        type.GetMethod("SetPreviewImage").Invoke(item,new object[]{System.IO.Path.Combine(dir,"Cover.jpg")});
    };
    return await (Task<ulong>)original.DynamicInvoke(target,path,micro,setup,note);
};
submit.SetValue(pub,Delegate.CreateDelegate(submit.PropertyType,withDescription.Target,withDescription.Method));
await pub.Publish(null,default);
if (!pub.IsWorkshopUploaded || !string.IsNullOrEmpty(pub.WorkshopWarning)) return "Upload failed";
var remote=await Editor.ProjectPublisher.GetWorkshopItemInfoAsync(id);
return remote.Description?.Replace("\r","").Trim()==desc.Replace("\r","") ? "Published" : "Description not verified";
