package lucaslima.lumecraft;

import java.io.InputStream;
import java.nio.FloatBuffer;
import java.nio.IntBuffer;
import java.util.Scanner;
import org.lwjgl.BufferUtils;
import static org.lwjgl.opengl.GL11.*;
import static org.lwjgl.opengl.GL12.GL_CLAMP_TO_EDGE;
import static org.lwjgl.opengl.GL13.*;
import static org.lwjgl.opengl.GL14.GL_DEPTH_COMPONENT24;
import static org.lwjgl.opengl.GL20.*;

final class Beam {
    private final IntBuffer viewport=BufferUtils.createIntBuffer(16);
    private final FloatBuffer projection=BufferUtils.createFloatBuffer(16);
    private int program, scene, depth, width, height;
    private int sizeLoc, aimLoc, projLoc, radiusLoc, powerLoc, rangeLoc, marksLoc;

    private int compile(int type,String file) {
        InputStream in=Beam.class.getResourceAsStream("/assets/lumecraft/"+file);
        if(in==null) throw new IllegalStateException(file);
        int shader=glCreateShader(type);
        try(Scanner scanner=new Scanner(in,"UTF-8")) {
            glShaderSource(shader,scanner.useDelimiter("\\A").next());
        }
        glCompileShader(shader);
        if(glGetShaderi(shader,GL_COMPILE_STATUS)==GL_FALSE)
            throw new IllegalStateException(glGetShaderInfoLog(shader,4096));
        return shader;
    }
    private int location(String name) {return glGetUniformLocation(program,name);}
    private void init() {
        int vs=compile(GL_VERTEX_SHADER,"beam.vert"),fs=compile(GL_FRAGMENT_SHADER,"beam.frag");
        program=glCreateProgram();
        glAttachShader(program,vs); glAttachShader(program,fs);
        glLinkProgram(program);
        glDeleteShader(vs); glDeleteShader(fs);
        if(glGetProgrami(program,GL_LINK_STATUS)==GL_FALSE)
            throw new IllegalStateException(glGetProgramInfoLog(program,4096));
        glUseProgram(program);
        glUniform1i(location("scene"),0);
        glUniform1i(location("depthMap"),1);
        sizeLoc=location("resolution"); aimLoc=location("target"); projLoc=location("projection");
        radiusLoc=location("radius"); powerLoc=location("power"); rangeLoc=location("reach");
        marksLoc=location("marks");
        scene=glGenTextures(); depth=glGenTextures();
    }
    private void capture(int unit,int texture,int format,int w,int h) {
        glActiveTexture(unit);
        glBindTexture(GL_TEXTURE_2D,texture);
        int x=viewport.get(0), y=viewport.get(1);
        if(w!=width || h!=height) {
            glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,GL_NEAREST);
            glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MAG_FILTER,GL_NEAREST);
            glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_S,GL_CLAMP_TO_EDGE);
            glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_T,GL_CLAMP_TO_EDGE);
            glCopyTexImage2D(GL_TEXTURE_2D,0,format,x,y,w,h,0);
        } else glCopyTexSubImage2D(GL_TEXTURE_2D,0,0,0,x,y,w,h);
    }
    void draw(Link.State s) {
        glGetInteger(GL_VIEWPORT,viewport);
        int w=viewport.get(2),h=viewport.get(3);
        if(w<2 || h<2) return;
        glGetFloat(GL_PROJECTION_MATRIX,projection);
        int old=glGetInteger(GL_CURRENT_PROGRAM), unit=glGetInteger(GL_ACTIVE_TEXTURE);
        glPushAttrib(GL_ALL_ATTRIB_BITS);
        try {
            if(program==0) init();
            glUseProgram(program);
            capture(GL_TEXTURE0,scene,GL_RGBA8,w,h);
            capture(GL_TEXTURE1,depth,GL_DEPTH_COMPONENT24,w,h);
            width=w; height=h;
            glDisable(GL_BLEND); glDisable(GL_ALPHA_TEST); glDisable(GL_CULL_FACE);
            glDisable(GL_DEPTH_TEST); glDepthMask(false); glDisable(GL_LIGHTING);
            glDisable(GL_SCISSOR_TEST); glDisable(GL_STENCIL_TEST);
            glUniform2f(sizeLoc,w,h);
            glUniform2f(aimLoc,s.x,1-s.y);
            glUniform4f(projLoc,projection.get(0),projection.get(5),projection.get(10),projection.get(14));
            glUniform1f(radiusLoc,s.radius);
            glUniform1f(powerLoc,s.on ? s.brightness : 0f);
            glUniform1f(rangeLoc,s.range);
            glUniform1i(marksLoc,s.markers?1:0);
            glBegin(GL_TRIANGLE_STRIP);
            glVertex2f(-1,-1); glVertex2f(1,-1);
            glVertex2f(-1,1); glVertex2f(1,1);
            glEnd();
        } finally {
            glUseProgram(old);
            glPopAttrib();
            glActiveTexture(unit);
        }
    }
}
