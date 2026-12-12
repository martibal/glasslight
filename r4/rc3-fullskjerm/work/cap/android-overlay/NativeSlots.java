package __APP_PACKAGE__;

import android.content.Context;
import android.util.AtomicFile;
import android.webkit.JavascriptInterface;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONObject;

/** Synchronous native persistence. Each P3-6 slot has its own AtomicFile. */
public final class NativeSlots {
    private static final String BASE="glasslight.phase13.test.v1";
    private static final Set<String> KEYS=new HashSet<>(Arrays.asList(BASE,BASE+".mirror",BASE+".previous",BASE+".new",BASE+".reset-stage","glasslight.master.lab115.v1","glasslight.master.lab115.v1.previous","glasslight.experience.v1","glasslight.phase13.test.daily.v1"));
    private static final int MAX=32*1024*1024;
    private final File dir, legacyDir;
    private boolean layoutReady=false;
    public NativeSlots(Context ctx) {
        dir=new File(ctx.getFilesDir(),"glasslight-slots-v1");
        legacyDir=new File(ctx.getNoBackupFilesDir(),"glasslight-slots-v1");
    }
    private void ensureLayout() throws IOException {
        if(layoutReady)return;
        String markerValue=read(marker());
        if(markerValue!=null&&!"1".equals(markerValue))throw new IOException("Storage marker invalid");
        SlotDirectory.migrate(legacyDir,dir,"1".equals(markerValue));
        layoutReady=true;
    }
    private AtomicFile file(String key) { if(!KEYS.contains(key))throw new IllegalArgumentException("Unknown slot"); return new AtomicFile(new File(dir,key)); }
    private AtomicFile marker(){return new AtomicFile(new File(dir,"initialized-v1"));}
    private String read(AtomicFile f) throws IOException {
        try{return new String(f.readFully(),StandardCharsets.UTF_8);}catch(FileNotFoundException e){if(f.getBaseFile().exists()||new File(f.getBaseFile()+".bak").exists())throw e;return null;}
    }
    private void put(AtomicFile f,String value) throws IOException {
        byte[] bytes=value.getBytes(StandardCharsets.UTF_8);if(bytes.length>MAX)throw new IOException("Slot size limit");
        if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException("Slot directory unavailable");
        if(value.equals(read(f)))return;
        FileOutputStream out=null;
        try{out=f.startWrite();out.write(bytes);out.getFD().sync();f.finishWrite(out);out=null;}
        catch(IOException|RuntimeException e){if(out!=null)f.failWrite(out);throw e;}
        if(!value.equals(read(f)))throw new IOException("Slot verification failed");
    }
    private boolean ready() throws IOException {ensureLayout();String m=read(marker());if(m==null)return false;if(!"1".equals(m))throw new IOException("Storage marker invalid");return true;}
    @JavascriptInterface public synchronized boolean isReady(){try{return ready();}catch(IOException e){throw new IllegalStateException("Native storage unavailable",e);}}
    /** Seed once from same-origin WebView storage. Partial seeds are retried, never overwritten with different bytes. */
    @JavascriptInterface public synchronized boolean seed(String json){try{
        if(ready())return true;JSONObject data=new JSONObject(json);
        for(String key:KEYS){String existing=read(file(key));String value=data.isNull(key)?null:data.getString(key);if(existing!=null&&!existing.equals(value))throw new IOException("Conflicting pre-existing native slot");}
        for(String key:KEYS){if(!data.isNull(key))put(file(key),data.getString(key));}
        put(marker(),"1");return ready();
    }catch(Exception e){throw new IllegalStateException("Native migration failed",e);}}
    @JavascriptInterface public synchronized String getItem(String key){try{if(!ready())throw new IOException("Native storage not initialized");return read(file(key));}catch(IOException e){throw new IllegalStateException("Native read failed",e);}}
    @JavascriptInterface public synchronized boolean setItem(String key,String value){try{if(!ready()||value==null)throw new IOException("Native storage not initialized");put(file(key),value);return true;}catch(IOException e){throw new IllegalStateException("Native write failed",e);}}
    @JavascriptInterface public synchronized boolean removeItem(String key){try{if(!ready())throw new IOException("Native storage not initialized");AtomicFile f=file(key);f.delete();if(read(f)!=null)throw new IOException("Native deletion failed");return true;}catch(IOException e){throw new IllegalStateException("Native deletion failed",e);}}
}
