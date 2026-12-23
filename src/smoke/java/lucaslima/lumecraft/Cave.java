package lucaslima.lumecraft;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import net.minecraft.block.Block;
import net.minecraft.util.BlockPos;
import net.minecraft.util.MathHelper;
import net.minecraft.world.EnumSkyBlock;
import net.minecraft.world.World;

final class Cave implements Comparable<Cave> {
    private static final int RADIUS = 72;
    private static final int REACH = 30;
    private static final float RAD = (float) Math.PI / 180;

    final double x, y, z;
    float yaw;
    double score;

    private Cave(BlockPos pos, double score) {
        x = pos.getX() + .5;
        y = pos.getY();
        z = pos.getZ() + .5;
        this.score = score;
    }

    @Override
    public int compareTo(Cave other) {
        return Double.compare(other.score, score);
    }

    static List<Cave> find(World world, BlockPos center) {
        List<Cave> found = new ArrayList<Cave>();
        for (int x = -RADIUS; x <= RADIUS; x += 2)
            for (int z = -RADIUS; z <= RADIUS; z += 2)
                for (int y = 13; y < 46; y++) {
                    BlockPos pos = new BlockPos(center.getX() + x, y, center.getZ() + z);
                    if (fits(world, pos)) found.add(new Cave(pos, openness(world, pos)));
                }
        Collections.sort(found);
        List<Cave> best = new ArrayList<Cave>(found.subList(0, Math.min(260, found.size())));
        for (Cave cave : best) {
            cave.score = 0;
            for (int yaw = 0; yaw < 360; yaw += 30) {
                double score = view(world, cave, yaw);
                if (score > cave.score) {
                    cave.score = score;
                    cave.yaw = yaw;
                }
            }
        }
        Collections.sort(best);
        return best;
    }

    private static boolean fits(World world, BlockPos pos) {
        return world.isAirBlock(pos) && world.isAirBlock(pos.up()) && world.isAirBlock(pos.up(2))
            && world.getBlockState(pos.down()).getBlock().isOpaqueCube()
            && world.getLightFor(EnumSkyBlock.SKY, pos.up()) == 0
            && world.getLightFor(EnumSkyBlock.BLOCK, pos.up()) == 0;
    }

    private static int openness(World world, BlockPos pos) {
        int total = 0;
        for (int x = -6; x <= 6; x += 2)
            for (int z = -6; z <= 6; z += 2)
                for (int y = 0; y < 6; y += 2)
                    if (world.isAirBlock(pos.add(x, y, z))) total++;
        return total;
    }

    private static double view(World world, Cave cave, float yaw) {
        double score = 0;
        for (int h = -40; h <= 40; h += 10)
            for (int v = -24; v <= 24; v += 8) {
                double distance = ray(world, cave, yaw + h, v);
                if (distance < 0) return 0;
                if (distance > 3 && distance < 24) score += Math.min(distance, 13);
            }
        return score;
    }

    private static double ray(World world, Cave cave, float yaw, float pitch) {
        double dx = -MathHelper.sin(yaw * RAD) * MathHelper.cos(pitch * RAD);
        double dy = -MathHelper.sin(pitch * RAD);
        double dz = MathHelper.cos(yaw * RAD) * MathHelper.cos(pitch * RAD);
        for (double d = .5; d < REACH; d += .5) {
            BlockPos pos = new BlockPos(cave.x + dx * d, cave.y + 1.62 + dy * d, cave.z + dz * d);
            Block block = world.getBlockState(pos).getBlock();
            if (block.getLightValue() > 0 || world.getLightFor(EnumSkyBlock.SKY, pos) > 0
                || world.getLightFor(EnumSkyBlock.BLOCK, pos) > 0) return -1;
            if (block.isOpaqueCube()) return d;
        }
        return REACH;
    }
}
