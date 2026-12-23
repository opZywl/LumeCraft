package lucaslima.lumecraft;

import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.common.event.FMLInitializationEvent;
import net.minecraftforge.fml.common.eventhandler.SubscribeEvent;
import net.minecraftforge.client.event.RenderWorldLastEvent;
import org.lwjgl.opengl.Display;

@Mod(modid="lumecraft",name="LumeCraft",version="1.0.0",acceptedMinecraftVersions="[1.8.9]",
     clientSideOnly=true,acceptableRemoteVersions="*")
public final class LumeCraft {
    private final Link link = new Link();
    private final Beam renderer = new Beam();
    private boolean failed;

    @Mod.EventHandler
    public void init(FMLInitializationEvent event) {
        MinecraftForge.EVENT_BUS.register(this);
        Thread listener = new Thread(link, "LumeCraft local");
        listener.setDaemon(true);
        listener.start();
    }

    @SubscribeEvent
    public void draw(RenderWorldLastEvent event) {
        if (failed) return;
        link.aspect = (float) Display.getWidth() / Math.max(1,Display.getHeight());
        link.frameTime = System.nanoTime();
        Link.State state = link.state;
        if ((!state.on && !state.markers) || System.nanoTime()-state.received > 1700000000L) return;
        try {
            renderer.draw(state);
        } catch (RuntimeException e) {
            failed = true;
            link.frameTime = 0;
            System.err.println("[LumeCraft] Falha ao carregar o shader. Efeito desativado.");
            e.printStackTrace();
        }
    }
}
