package no.qa.fixture;
import java.io.*;
import java.nio.file.*;
import java.util.*;

/** Actual filesystem tests of the same Java helper compiled into Android. */
public class SlotDirectoryTest {
 static int tests=0;
 static void check(boolean b,String label){if(!b)throw new AssertionError(label);System.out.println("PASS "+label);tests++;}
 static void write(File d,String k,String v)throws IOException{Files.createDirectories(d.toPath());Files.writeString(new File(d,k).toPath(),v);}
 static boolean fails(File a,File b,boolean ready){try{SlotDirectory.migrate(a,b,ready);return false;}catch(IOException e){return true;}}
 static String read(File d,String k)throws IOException{return Files.readString(new File(d,k).toPath());}
 public static void main(String[] args)throws Exception{
   File root=Files.createTempDirectory("glasslight-slots").toFile();
   try {
     File legacy=new File(root,"legacy"),target=new File(root,"target");
     SlotDirectory.migrate(legacy,target,false);check(!target.exists(),"fresh install stays uninitialized");
     write(legacy,"initialized-v1","1");write(legacy,"main","rev-138");write(legacy,"mirror","rev-138");write(legacy,"previous","rev-137");write(legacy,"old.bak","recovery");
     SlotDirectory.migrate(legacy,target,false);check(!legacy.exists()&&read(target,"main").equals("rev-138")&&read(target,"previous").equals("rev-137")&&read(target,"mirror").equals("rev-138")&&read(target,"initialized-v1").equals("1")&&read(target,"old.bak").equals("recovery"),"legacy complete atomic directory move");
     SlotDirectory.migrate(legacy,target,true);check(read(target,"main").equals("rev-138"),"repeat migration preserves revision");
     write(legacy,"main","older");SlotDirectory.migrate(legacy,target,true);check(read(target,"main").equals("rev-138")&&read(legacy,"main").equals("older"),"initialized restored target takes precedence; old data untouched");
     File partial=new File(root,"partial");write(partial,"main","partial");check(fails(legacy,partial,false)&&read(legacy,"main").equals("older")&&read(partial,"main").equals("partial"),"conflict fails closed; neither directory changed");
     File impossible=new File(root,"missing-parent/dest");check(fails(legacy,impossible,false)&&read(legacy,"main").equals("older"),"rename failure preserves legacy");
     File empty=new File(root,"empty");Files.createDirectory(empty.toPath());SlotDirectory.migrate(legacy,empty,false);check(!legacy.exists()&&read(empty,"main").equals("older"),"empty destination safely replaced");
     File invalid=new File(root,"file");Files.writeString(invalid.toPath(),"not a directory");check(fails(empty,invalid,false)&&read(empty,"main").equals("older"),"invalid destination fails closed");
     File incomplete=new File(root,"incomplete");write(incomplete,"main","partial-seed");File newDir=new File(root,"newdir");SlotDirectory.migrate(incomplete,newDir,false);check(!incomplete.exists()&&read(newDir,"main").equals("partial-seed")&&!new File(newDir,"initialized-v1").exists(),"partial seed preserved without fabricating readiness");
     System.out.println("PASS "+tests+" migration filesystem tests");
   } finally {try(var s=Files.walk(root.toPath())){for(Path f:s.sorted(Comparator.reverseOrder()).toList())Files.deleteIfExists(f);}}
 }
}
