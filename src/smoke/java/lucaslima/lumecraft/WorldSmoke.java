package lucaslima.lumecraft;

import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.List;
import java.util.Map;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiMainMenu;
import net.minecraft.entity.player.EntityPlayerMP;
import net.minecraft.init.Blocks;
import net.minecraft.item.ItemStack;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.GameRules;
import net.minecraft.world.WorldServer;
import net.minecraft.world.WorldSettings;
import net.minecraft.world.WorldType;
import net.minecraft.world.storage.ISaveFormat;
import net.minecraftforge.client.event.RenderWorldLastEvent;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.fml.common.Loader;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.common.ModContainer;
import net.minecraftforge.fml.common.event.FMLInitializationEvent;
import net.minecraftforge.fml.common.eventhandler.EventPriority;
import net.minecraftforge.fml.common.eventhandler.SubscribeEvent;
import net.minecraftforge.fml.common.gameevent.TickEvent;
import static org.lwjgl.opengl.GL11.*;

@Mod(modid = "lumecraftsmoke", name = "LumeCraft Smoke", version = "1", clientSideOnly = true)
public final class WorldSmoke {
    private static final String WORLD = "lumecraft-smoke";
    private static final long SEED = Long.getLong("lumecraft.seed", 20261223L);
    private static final File OUTPUT = new File(System.getProperty("lumecraft.output", "smoke"));
    private static final int TIMEOUT = 20 * 150;
    private static final int SETTLE = 120;

    private final Minecraft mc = Minecraft.getMinecraft();
    private final JsonObject result = new JsonObject();
    private final JsonArray errors = new JsonArray();
    private final Step[] steps = {
        new Step("apagada", false, .5f, .5f, .22f, 28, false),
        new Step("centro", true, .5f, .5f, .22f, 28, false),
        new Step("canto", true, .27f, .34f, .22f, 28, false),
        new Step("alcance", true, .5f, .5f, .22f, 5, false),
        new Step("marcas", false, .5f, .5f, .22f, 28, true)
    };

    private LumeCraft mod;
    private volatile Cave cave;
    private volatile boolean searched;
    private boolean opened, arrived, done;
    private int ticks, waited, stable, current, litAtCenter;
    private Frame before;

    private static final class Step {
        final String name;
        final boolean on, markers;
        final float x, y, radius, range;

        Step(String name, boolean on, float x, float y, float radius, float range, boolean markers) {
            this.name = name;
            this.on = on;
            this.x = x;
            this.y = y;
            this.radius = radius;
            this.range = range;
            this.markers = markers;
        }

        boolean received(Link.State state) {
            return state.on == on && state.markers == markers && state.x == x && state.y == y
                && state.radius == radius && state.range == range;
        }

        void ask() {
            JsonObject request = new JsonObject();
            request.addProperty("on", on);
            request.addProperty("x", x);
            request.addProperty("y", y);
            request.addProperty("radius", radius);
            request.addProperty("brightness", 1.1f);
            request.addProperty("range", range);
            request.addProperty("markers", markers);
            request.addProperty("mode", "touch");
            System.out.println("LUME-SMOKE " + request);
        }
    }

    @Mod.EventHandler
    public void init(FMLInitializationEvent event) {
        MinecraftForge.EVENT_BUS.register(this);
    }

    private void check(boolean valid, String problem) {
        if (!valid) errors.add(new JsonPrimitive(problem));
    }

    @SubscribeEvent
    public void tick(TickEvent.ClientTickEvent event) {
        if (event.phase != TickEvent.Phase.END || done) return;
        if (++ticks > TIMEOUT) {
            check(false, "Tempo esgotado em " + (arrived ? steps[current].name : opened ? "caverna" : "menu"));
            finish();
            return;
        }
        if (!opened) {
            if (mc.currentScreen instanceof GuiMainMenu) open();
            return;
        }
        if (mc.thePlayer == null || mc.theWorld == null) return;
        if (mc.currentScreen != null) mc.displayGuiScreen(null);
        if (mc.inGameHasFocus) mc.setIngameNotInFocus();
        mc.thePlayer.capabilities.isFlying = true;
        if (!arrived) {
            travel();
            return;
        }
        if (++waited < SETTLE) return;
        if (waited % 20 == 0) steps[current].ask();
        stable = steps[current].received(mod.link.state) ? stable + 1 : 0;
    }

    private void open() {
        opened = true;
        ModContainer container = Loader.instance().getIndexedModList().get("lumecraft");
        mod = (LumeCraft) container.getMod();
        result.addProperty("versao", container.getVersion());
        result.addProperty("placa", glGetString(GL_RENDERER) + " / " + glGetString(GL_VERSION));
        mc.gameSettings.gammaSetting = 0;
        mc.gameSettings.renderDistanceChunks = 6;
        mc.gameSettings.viewBobbing = false;
        mc.gameSettings.hideGUI = false;
        mc.gameSettings.fancyGraphics = true;
        mc.gameSettings.pauseOnLostFocus = false;
        ISaveFormat saves = mc.getSaveLoader();
        saves.flushCache();
        saves.deleteWorldDirectory(WORLD);
        mc.launchIntegratedServer(WORLD, "LumeCraft Smoke",
            new WorldSettings(SEED, WorldSettings.GameType.CREATIVE, false, false, WorldType.DEFAULT));
    }

    private void travel() {
        if (!searched) {
            searched = true;
            final MinecraftServer server = mc.getIntegratedServer();
            server.addScheduledTask(new Runnable() {
                @Override
                public void run() {
                    WorldServer world = server.worldServerForDimension(0);
                    GameRules rules = world.getGameRules();
                    rules.setOrCreateGameRule("doMobSpawning", "false");
                    rules.setOrCreateGameRule("doDaylightCycle", "false");
                    rules.setOrCreateGameRule("randomTickSpeed", "0");
                    List<Cave> found = Cave.find(world, world.getSpawnPoint());
                    if (found.isEmpty()) return;
                    Cave best = found.get(0);
                    EntityPlayerMP player = server.getConfigurationManager().playerEntityList.get(0);
                    player.inventory.setInventorySlotContents(player.inventory.currentItem, new ItemStack(Blocks.stone));
                    player.playerNetServerHandler.setPlayerLocation(best.x, best.y, best.z, best.yaw, 6);
                    cave = best;
                }
            });
        }
        if (cave == null || mc.thePlayer.getDistanceSq(cave.x, cave.y, cave.z) > 1) return;
        arrived = true;
        result.addProperty("caverna", (int) cave.x + " " + (int) cave.y + " " + (int) cave.z);
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public void beforeBeam(RenderWorldLastEvent event) {
        before(false);
    }

    @SubscribeEvent(priority = EventPriority.LOWEST)
    public void afterBeam(RenderWorldLastEvent event) {
        after(false);
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public void beforeMarkers(TickEvent.RenderTickEvent event) {
        if (event.phase == TickEvent.Phase.END) before(true);
    }

    @SubscribeEvent(priority = EventPriority.LOWEST)
    public void afterMarkers(TickEvent.RenderTickEvent event) {
        if (event.phase == TickEvent.Phase.END) after(true);
    }

    private void before(boolean markers) {
        if (done || steps[current].markers != markers) return;
        before = stable > 3 ? new Frame(mc.displayWidth, mc.displayHeight) : null;
    }

    private void after(boolean markers) {
        if (done || before == null || steps[current].markers != markers) return;
        Step step = steps[current];
        int error = glGetError();
        check(error == 0, step.name + ": erro " + error + " do OpenGL");
        check(!mod.failed, step.name + ": o shader foi desativado");
        Frame after = new Frame(mc.displayWidth, mc.displayHeight);
        for (Map.Entry<String, Integer> entry : before.state.entrySet())
            check(entry.getValue().equals(after.state.get(entry.getKey())),
                step.name + ": " + entry.getKey() + " mudou de " + entry.getValue() + " para " + after.state.get(entry.getKey()));
        measure(step, after);
        try {
            after.save(new File(OUTPUT, step.name + ".png"));
        } catch (IOException e) {
            check(false, step.name + ": " + e.getMessage());
        }
        before = null;
        stable = 0;
        if (++current == steps.length) finish();
        else steps[current].ask();
    }

    private void measure(Step step, Frame after) {
        double cx = step.x * after.width, cy = (1 - step.y) * after.height, radius = step.radius * after.height;
        int changed = 0, leaked = 0, inside = 0, lit = 0;
        double lightBefore = 0, lightAfter = 0, gain = 0, gainX = 0, gainY = 0;
        for (int i = 0; i < after.colors.length; i++) {
            double x = i % after.width + .5, y = i / after.width + .5, r = Math.hypot(x - cx, y - cy) / radius;
            boolean different = before.colors[i] != after.colors[i];
            if (different) changed++;
            if (r > 1.36) {
                if (different) leaked++;
                continue;
            }
            double a = Frame.luminance(before.colors[i]), b = Frame.luminance(after.colors[i]);
            double extra = Math.max(0, b - a);
            gain += extra;
            gainX += extra * x;
            gainY += extra * y;
            if (r >= .7) continue;
            inside++;
            lightBefore += a;
            lightAfter += b;
            if (b > a + 4) lit++;
        }
        lightBefore /= inside;
        lightAfter /= inside;
        double drift = gain == 0 ? 1 : Math.hypot(gainX / gain - cx, gainY / gain - cy) / radius;
        JsonObject data = new JsonObject();
        data.addProperty("pixelsAlterados", changed);
        data.addProperty("brilhoAntes", round(lightBefore));
        data.addProperty("brilhoDepois", round(lightAfter));
        data.addProperty("areaAcesa", round((double) lit / inside));
        data.addProperty("desvioDaMira", round(drift));
        data.addProperty("bitsPorCor", glGetInteger(GL_RED_BITS));
        result.add(step.name, data);
        if (step.markers) {
            for (double x : new double[] {.04, .96})
                for (double y : new double[] {.06, .94}) {
                    int color = after.color(x, y);
                    check(Math.abs((color >> 16) - 128) < 3 && (color >> 8 & 255) < 3 && Math.abs((color & 255) - 118) < 3,
                        "marcas: canto " + x + " " + y + " com a cor " + Integer.toHexString(color));
                }
            int side = Math.round(.056f * after.height);
            check(changed <= 4 * side * side, "marcas: " + changed + " pixels mudaram");
            return;
        }
        if (!step.on) {
            check(changed == 0, step.name + ": " + changed + " pixels mudaram com a lanterna desligada");
            return;
        }
        check(leaked == 0, step.name + ": " + leaked + " pixels mudaram fora do feixe");
        if (step.range < 10) {
            check(lit < litAtCenter, step.name + ": o alcance curto acendeu " + lit + " pixels, o longo " + litAtCenter);
            return;
        }
        if (litAtCenter == 0) litAtCenter = lit;
        check(lit > inside * .8, step.name + ": so " + lit + " de " + inside + " pixels acenderam");
        check(lightAfter > 60 && lightAfter > lightBefore * 4, step.name + ": brilho foi de " + round(lightBefore) + " para " + round(lightAfter));
        check(drift < .45, step.name + ": o centro da luz ficou a " + round(drift) + " raio da mira");
    }

    private static double round(double value) {
        return Math.round(value * 1000) / 1000d;
    }

    private void finish() {
        done = true;
        result.add("erros", errors);
        try {
            if (!OUTPUT.isDirectory() && !OUTPUT.mkdirs()) throw new IOException("Sem acesso a " + OUTPUT);
            String text = new GsonBuilder().setPrettyPrinting().create().toJson(result);
            Files.write(new File(OUTPUT, "resultado.json").toPath(), text.getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            e.printStackTrace();
        }
        mc.shutdown();
    }
}
