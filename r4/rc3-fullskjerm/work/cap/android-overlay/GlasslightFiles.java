package __APP_PACKAGE__;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name="GlasslightFiles")
public class GlasslightFiles extends Plugin {
    private boolean busy=false;
    private File stagingDir(){return new File(getContext().getCacheDir(),"glasslight-exports");}
    private void purgeOld(File dir){File[] files=dir.listFiles();if(files!=null)for(File f:files)if(f.getName().startsWith("glasslight-export-")&&System.currentTimeMillis()-f.lastModified()>86400000L)f.delete();}
    @PluginMethod public void exportBackup(PluginCall call){
        if(busy){call.reject("Export already open");return;}
        String text=call.getString("text");
        if(text==null){call.reject("Invalid backup");return;}
        byte[] bytes=text.getBytes(StandardCharsets.UTF_8);
        if(bytes.length>32*1024*1024){call.reject("Invalid backup size");return;}
        File tmp=null;
        try{
            File dir=stagingDir();if(!dir.isDirectory()&&!dir.mkdirs())throw new java.io.IOException("Export staging directory unavailable");purgeOld(dir);
            tmp=File.createTempFile("glasslight-export-",".json",dir);
            try(FileOutputStream out=new FileOutputStream(tmp)){out.write(bytes);out.getFD().sync();}
            // Keep only an opaque local file name in Capacitor's saved Activity state, not a large profile.
            call.getData().remove("text");call.getData().put("stagedFile",tmp.getName());
            Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.setType("application/json");i.addCategory(Intent.CATEGORY_OPENABLE);i.putExtra(Intent.EXTRA_TITLE,"Glasslight_progress.json");
            busy=true;startActivityForResult(call,i,"onExport");
        }catch(Exception e){busy=false;if(tmp!=null)tmp.delete();call.reject("Unable to prepare export");}
    }
    @ActivityCallback private void onExport(PluginCall call,ActivityResult result){
        busy=false;if(call==null)return;
        String name=call.getString("stagedFile");if(name==null||!name.matches("glasslight-export-[A-Za-z0-9-]+\\.json")){call.reject("Backup staging unavailable");return;}
        File tmp=new File(stagingDir(),name);
        try{
            if(result.getResultCode()!=Activity.RESULT_OK||result.getData()==null){JSObject ret=new JSObject();ret.put("saved",false);call.resolve(ret);return;}
            Uri uri=result.getData().getData();if(uri==null){call.reject("Missing destination");return;}
            try(FileInputStream in=new FileInputStream(tmp);OutputStream out=getContext().getContentResolver().openOutputStream(uri,"wt")){
                if(out==null)throw new java.io.IOException("No output stream");byte[] buffer=new byte[65536];int n;while((n=in.read(buffer))!=-1)out.write(buffer,0,n);out.flush();
            }
            JSObject ret=new JSObject();ret.put("saved",true);call.resolve(ret);
        }catch(Exception e){call.reject("Backup write failed");}finally{tmp.delete();}
    }
}
