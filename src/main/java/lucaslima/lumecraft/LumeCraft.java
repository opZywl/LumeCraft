package lucaslima.lumecraft;

import net.minecraft.client.Minecraft;
import net.minecraftforge.client.event.RenderWorldLastEvent;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.common.event.FMLInitializationEvent;
import net.minecraftforge.fml.common.eventhandler.SubscribeEvent;
import net.minecraftforge.fml.common.gameevent.TickEvent;
import org.lwjgl.opengl.Display;

@Mod(modid="lumecraft",name="LumeCraft",acceptedMinecraftVersions="[1.8.9]",
     clientSideOnly=true,acceptableRemoteVersions="*")
public final class LumeCraft {
    final Link link = new Link();
    private final Beam renderer = new Beam();
    private boolean inWorld;
    boolean failed;

    @Mod.EventHandler
    public void init(FMLInitializationEvent event) {
        MinecraftForge.EVENT_BUS.register(this);
        Thread listener = new Thread(link, "LumeCraft local");
        listener.setDaemon(true);
        listener.start();
    }

    private Link.State current() {
        Link.State state = link.state;
        boolean active = (state.on || state.markers) && System.nanoTime()-state.received <= 1700000000L;
        return active && !failed ? state : null;
    }

    private void disable(RuntimeException e) {
        failed = true;
        link.frameTime = 0;
        System.err.println("[LumeCraft] Falha ao carregar o shader. Efeito desativado.");
        e.printStackTrace();
    }

    @SubscribeEvent
    public void frame(TickEvent.RenderTickEvent event) {
        Link.State state = current();
        if (event.phase == TickEvent.Phase.START) {
            inWorld = false;
            if (state != null) renderer.refine(Minecraft.getMinecraft().getFramebuffer());
        } else if (inWorld && state != null && state.markers) renderer.mark();
    }

    @SubscribeEvent
    public void draw(RenderWorldLastEvent event) {
        if (failed) return;
        inWorld = true;
        link.aspect = (float) Display.getWidth() / Math.max(1,Display.getHeight());
        link.frameTime = System.nanoTime();
        Link.State state = current();
        if (state == null || !state.on) return;
        try {
            renderer.draw(state);
        } catch (RuntimeException e) {
            disable(e);
        }
    }
}
